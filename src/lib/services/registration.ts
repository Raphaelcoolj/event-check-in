import { Types } from "mongoose";
import type { z } from "zod";
import { dbConnect } from "@/lib/db";
import { eventPrefixFromName, hashToken } from "@/lib/tokens";
import { createCredential } from "@/lib/services/credentials";
import { writeAudit } from "@/lib/audit";
import type { FormField } from "@/models/types";
import { Event, type IEvent } from "@/models/Event";
import { Guest, type IGuest } from "@/models/Guest";
import {
  InvitationCampaign,
  type IInvitationCampaign,
} from "@/models/InvitationCampaign";
import type { registrationSchema } from "@/lib/validation";
import type { GuestInvitationType } from "@/lib/constants";

export type RegistrationInput = z.infer<typeof registrationSchema>;

export class RegistrationError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    message: string,
    status = 400,
    code = "REGISTRATION_ERROR",
    details?: unknown,
  ) {
    super(message);
    this.name = "RegistrationError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type PublicGuest = {
  id: string;
  fullName: string;
  guestReference: string;
  invitationType: GuestInvitationType;
  invitationCategory: string;
  rsvpStatus: string;
  approvalStatus: string;
  attendeeType: "primary" | "plus_one";
};

export type AttendeeCredential = {
  fullName: string;
  reference: string;
  pin?: string;
  status: "active" | "pending" | "revoked";
};

export type RegistrationOutcome = {
  primary: PublicGuest;
  attendees: PublicGuest[];
  credentials: {
    reference: string;
    pin?: string;
    status: "active" | "pending" | "revoked";
  };
  attendeeCredentials: AttendeeCredential[];
  pendingApproval: boolean;
  declined: boolean;
  event: {
    name: string;
    slug: string;
    date: string;
    startTime: string;
    timezone: string;
    venueName: string;
  };
};

function toPublicGuest(guest: IGuest): PublicGuest {
  return {
    id: guest._id.toString(),
    fullName: guest.fullName,
    guestReference: guest.guestReference,
    invitationType: guest.invitationType,
    invitationCategory: guest.invitationCategory,
    rsvpStatus: guest.rsvpStatus,
    approvalStatus: guest.approvalStatus,
    attendeeType: guest.attendeeType,
  };
}

export function validateCustomResponses(
  fields: FormField[],
  responses: Record<string, unknown>,
): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  const errors: { path: string; message: string }[] = [];

  for (const field of fields) {
    const raw = responses[field.id];
    const isCheckbox = field.type === "checkbox";
    const value = isCheckbox
      ? Array.isArray(raw)
        ? raw.map(String).filter(Boolean)
        : typeof raw === "string" && raw.length > 0
          ? [raw]
          : []
      : typeof raw === "string"
        ? raw.trim()
        : raw === undefined || raw === null
          ? ""
          : String(raw);

    const isEmpty = isCheckbox
      ? value.length === 0
      : String(value).trim().length === 0;

    if (field.required && isEmpty) {
      errors.push({ path: field.id, message: `${field.label} is required.` });
      continue;
    }

    if (isEmpty) continue;

    if (field.type === "number") {
      const num = Number(value);
      if (!Number.isFinite(num)) {
        errors.push({ path: field.id, message: `${field.label} must be a number.` });
        continue;
      }
      cleaned[field.id] = num;
      continue;
    }

    if (field.type === "email") {
      const email = String(value);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push({
          path: field.id,
          message: `${field.label} must be a valid email.`,
        });
        continue;
      }
    }

    if (["select", "radio", "checkbox"].includes(field.type)) {
      const values = isCheckbox ? (value as string[]) : [String(value)];
      const invalid = values.filter((item) => !field.options.includes(item));
      if (invalid.length > 0) {
        errors.push({
          path: field.id,
          message: `${field.label} contains an invalid option.`,
        });
        continue;
      }
    }

    cleaned[field.id] = value;
  }

  if (errors.length > 0) {
    throw new RegistrationError(
      "Please check the highlighted fields.",
      422,
      "VALIDATION_ERROR",
      errors,
    );
  }

  return cleaned;
}

function allowedPlusOnes(
  event: IEvent,
  campaign?: { plusOnesAllowed: number } | null,
): number {
  const limits = [
    event.capacity.maxPlusOnes,
    event.registrationSettings.plusOnesAllowed,
  ];
  if (campaign) limits.push(campaign.plusOnesAllowed);
  return Math.max(0, Math.min(...limits));
}

async function createGuestWithRetry<T>(
  build: () => Promise<T>,
  attempts = 4,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await build();
    } catch (error) {
      lastError = error;
      const code = (error as { code?: number }).code;
      if (code !== 11000) throw error;
    }
  }
  throw lastError;
}

type CreateGuestArgs = {
  event: IEvent;
  campaignId: Types.ObjectId | null;
  invitationType: GuestInvitationType;
  invitationCategory: string;
  fullName: string;
  email: string;
  phone: string;
  customResponses: Record<string, unknown>;
  rsvpStatus: "accepted" | "declined" | "pending";
  approvalStatus: "approved" | "pending" | "not_required";
  attendeeType: "primary" | "plus_one";
  plusOneOf: Types.ObjectId | null;
  issueCredentials: boolean;
};

type CreatedGuest = { guest: IGuest; pin?: string };

async function createGuest(args: CreateGuestArgs): Promise<CreatedGuest> {
  const prefix = eventPrefixFromName(args.event.name);
  return createGuestWithRetry(async () => {
    const credential = await createCredential(prefix, {
      issuePin: args.issueCredentials,
      revoked: args.rsvpStatus === "declined",
    });
    const now = new Date();
    const guest = await Guest.create({
      eventId: args.event._id,
      ownerId: args.event.ownerId,
      campaignId: args.campaignId,
      fullName: args.fullName,
      email: args.email,
      phone: args.phone,
      customResponses: args.customResponses,
      invitationType: args.invitationType,
      invitationCategory: args.invitationCategory,
      rsvpStatus: args.rsvpStatus,
      approvalStatus: args.approvalStatus,
      guestReference: credential.guestReference,
      pinHash: credential.pinHash ?? null,
      credentialStatus: credential.credentialStatus,
      credentialIssuedAt: credential.pinHash ? now : null,
      attendeeType: args.attendeeType,
      plusOneOf: args.plusOneOf,
    });
    return { guest, pin: credential.pin };
  });
}

function assertEventOpenForRegistration(event: IEvent, now: Date): void {
  if (!["published", "private"].includes(event.status)) {
    throw new RegistrationError(
      "Registration for this event is not open.",
      403,
      "EVENT_NOT_OPEN",
    );
  }
  const deadline = event.registrationSettings.deadline;
  if (deadline && new Date(deadline).getTime() <= now.getTime()) {
    throw new RegistrationError("Registration has closed.", 410, "REGISTRATION_CLOSED");
  }
}

function eventSummary(event: IEvent): RegistrationOutcome["event"] {
  return {
    name: event.name,
    slug: event.slug,
    date: event.date,
    startTime: event.startTime,
    timezone: event.timezone,
    venueName: event.venue.name,
  };
}

type CreatedAttendees = {
  primary: IGuest;
  attendees: IGuest[];
  pins: Map<string, string>;
};

async function createAttendees(
  event: IEvent,
  campaignId: Types.ObjectId | null,
  invitationType: GuestInvitationType,
  invitationCategory: string,
  input: RegistrationInput,
  rsvpStatus: "accepted" | "declined",
  approvalStatus: "approved" | "pending" | "not_required",
  issueCredentials: boolean,
): Promise<CreatedAttendees> {
  const customResponses =
    rsvpStatus === "accepted"
      ? validateCustomResponses(
          event.registrationSettings.customFormFields,
          input.customResponses,
        )
      : {};

  const primaryCreated = await createGuest({
    event,
    campaignId,
    invitationType,
    invitationCategory,
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    customResponses,
    rsvpStatus,
    approvalStatus,
    attendeeType: "primary",
    plusOneOf: null,
    issueCredentials,
  });

  const pins = new Map<string, string>();
  if (primaryCreated.pin) {
    pins.set(primaryCreated.guest._id.toString(), primaryCreated.pin);
  }
  const attendees: IGuest[] = [primaryCreated.guest];

  if (rsvpStatus === "accepted") {
    for (const plus of input.plusOnes) {
      const plusCreated = await createGuest({
        event,
        campaignId,
        invitationType,
        invitationCategory,
        fullName: plus.fullName,
        email: plus.email ?? "",
        phone: plus.phone ?? "",
        customResponses: {},
        rsvpStatus,
        approvalStatus,
        attendeeType: "plus_one",
        plusOneOf: primaryCreated.guest._id,
        issueCredentials,
      });
      if (plusCreated.pin) {
        pins.set(plusCreated.guest._id.toString(), plusCreated.pin);
      }
      attendees.push(plusCreated.guest);
    }
  }

  return { primary: primaryCreated.guest, attendees, pins };
}

function buildOutcome(
  event: IEvent,
  created: CreatedAttendees,
  pendingApproval: boolean,
  declined: boolean,
): RegistrationOutcome {
  const primary = created.primary;
  const primaryPin = created.pins.get(primary._id.toString());
  const primaryStatus: "active" | "pending" | "revoked" = declined
    ? "revoked"
    : pendingApproval
      ? "pending"
      : "active";

  return {
    primary: toPublicGuest(primary),
    attendees: created.attendees.map(toPublicGuest),
    credentials: {
      reference: primary.guestReference,
      pin: primaryPin,
      status: primaryStatus,
    },
    attendeeCredentials: created.attendees.map((guest) => {
      const pin = created.pins.get(guest._id.toString());
      return {
        fullName: guest.fullName,
        reference: guest.guestReference,
        pin,
        status: declined
          ? "revoked"
          : pin
            ? "active"
            : pendingApproval
              ? "pending"
              : "active",
      };
    }),
    pendingApproval,
    declined,
    event: eventSummary(event),
  };
}

export async function registerForPublicEvent(
  slug: string,
  input: RegistrationInput,
  meta: { ip?: string } = {},
): Promise<RegistrationOutcome> {
  await dbConnect();
  const now = new Date();

  const event = await Event.findOne({ slug }).lean<IEvent>();
  if (!event) {
    throw new RegistrationError("Event not found.", 404, "EVENT_NOT_FOUND");
  }
  assertEventOpenForRegistration(event, now);
  if (!event.registrationSettings.publicEnabled) {
    throw new RegistrationError(
      "Public registration is not available for this event.",
      403,
      "PUBLIC_REGISTRATION_DISABLED",
    );
  }

  const plusLimit = allowedPlusOnes(event);
  if (input.plusOnes.length > plusLimit) {
    throw new RegistrationError(
      `This event allows up to ${plusLimit} plus-one${plusLimit === 1 ? "" : "s"}.`,
      422,
      "PLUS_ONE_LIMIT",
    );
  }

  const isManual = event.registrationSettings.approvalMode === "manual";
  const attendeesCount = 1 + input.plusOnes.length;

  const reservedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      status: { $in: ["published", "private"] },
      "registrationSettings.publicEnabled": true,
      $expr: {
        $and: [
          {
            $or: [
              { $eq: [{ $ifNull: ["$registrationSettings.maxRegistrations", 0] }, 0] },
              {
                $lt: [
                  { $ifNull: ["$counters.publicRegistrations", 0] },
                  "$registrationSettings.maxRegistrations",
                ],
              },
            ],
          },
          {
            $or: [
              { $eq: [{ $ifNull: ["$capacity.maxGuests", 0] }, 0] },
              {
                $lte: [
                  {
                    $add: [
                      { $ifNull: ["$counters.attendees", 0] },
                      attendeesCount,
                    ],
                  },
                  "$capacity.maxGuests",
                ],
              },
            ],
          },
        ],
      },
    },
    {
      $inc: {
        "counters.publicRegistrations": 1,
        "counters.attendees": attendeesCount,
      },
    },
    { new: true },
  ).lean<IEvent>();

  if (!reservedEvent) {
    throw new RegistrationError(
      "Registration is closed or the event has reached capacity.",
      409,
      "EVENT_FULL",
    );
  }

  let created: CreatedAttendees;
  try {
    created = await createAttendees(
      event,
      null,
      "public",
      "General",
      input,
      "accepted",
      isManual ? "pending" : "approved",
      !isManual,
    );
  } catch (error) {
    await Event.updateOne(
      { _id: event._id },
      {
        $inc: {
          "counters.publicRegistrations": -1,
          "counters.attendees": -attendeesCount,
        },
      },
    );
    throw error;
  }

  await writeAudit({
    eventId: event._id.toString(),
    actorType: "guest",
    action: "guest.registered_public",
    targetType: "guest",
    targetId: created.primary._id.toString(),
    metadata: { attendees: attendeesCount, pending: isManual },
    ip: meta.ip,
  });

  return buildOutcome(event, created, isManual, false);
}

export async function registerForCampaign(
  token: string,
  input: RegistrationInput,
  meta: { ip?: string } = {},
): Promise<RegistrationOutcome> {
  await dbConnect();
  const now = new Date();
  const tokenHash = hashToken(token);

  const campaign = await InvitationCampaign.findOne({ tokenHash }).lean<IInvitationCampaign>();
  if (!campaign) {
    throw new RegistrationError(
      "This invitation link is not valid.",
      404,
      "INVITATION_NOT_FOUND",
    );
  }

  if (campaign.status === "revoked") {
    throw new RegistrationError(
      "This invitation has been revoked.",
      403,
      "INVITATION_REVOKED",
    );
  }
  if (
    campaign.status === "expired" ||
    (campaign.expiresAt && new Date(campaign.expiresAt).getTime() <= now.getTime())
  ) {
    await InvitationCampaign.updateOne(
      { _id: campaign._id, status: "active" },
      { $set: { status: "expired" } },
    );
    throw new RegistrationError(
      "This invitation has expired.",
      410,
      "INVITATION_EXPIRED",
    );
  }
  if (
    campaign.status === "exhausted" ||
    campaign.usedAllocations >= campaign.totalAllocations
  ) {
    throw new RegistrationError(
      "This invitation has reached its response limit.",
      409,
      "INVITATION_EXHAUSTED",
    );
  }

  const event = await Event.findById(campaign.eventId).lean<IEvent>();
  if (!event) {
    throw new RegistrationError("Event not found.", 404, "EVENT_NOT_FOUND");
  }
  assertEventOpenForRegistration(event, now);
  if (!event.registrationSettings.privateEnabled) {
    throw new RegistrationError(
      "Private invitations are currently disabled for this event.",
      403,
      "PRIVATE_INVITATIONS_DISABLED",
    );
  }

  if (
    campaign.kind === "individual" &&
    campaign.recipient?.email &&
    input.email !== campaign.recipient.email
  ) {
    throw new RegistrationError(
      "This invitation was issued to a different email address.",
      403,
      "INVITATION_EMAIL_MISMATCH",
    );
  }

  const plusLimit = allowedPlusOnes(event, campaign);
  if (input.plusOnes.length > plusLimit) {
    throw new RegistrationError(
      `This invitation allows up to ${plusLimit} plus-one${plusLimit === 1 ? "" : "s"}.`,
      422,
      "PLUS_ONE_LIMIT",
    );
  }

  if (input.rsvpStatus === "declined" && input.plusOnes.length > 0) {
    throw new RegistrationError(
      "Remove plus-one details when declining an invitation.",
      422,
      "INVALID_DECLINE",
    );
  }

  const isManual = event.registrationSettings.approvalMode === "manual";
  const rsvpStatus = input.rsvpStatus;
  const approvalStatus: "approved" | "pending" | "not_required" =
    rsvpStatus === "declined" ? "not_required" : isManual ? "pending" : "approved";
  const attendeesCount = rsvpStatus === "accepted" ? 1 + input.plusOnes.length : 0;

  const reservedCampaign = await InvitationCampaign.findOneAndUpdate(
    {
      _id: campaign._id,
      status: "active",
      $expr: { $lt: ["$usedAllocations", "$totalAllocations"] },
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    },
    { $inc: { usedAllocations: 1 } },
    { new: true },
  ).lean<IInvitationCampaign>();

  if (!reservedCampaign) {
    await InvitationCampaign.updateOne(
      { _id: campaign._id, status: "active" },
      { $set: { status: "exhausted" } },
    );
    throw new RegistrationError(
      "This invitation has reached its response limit.",
      409,
      "INVITATION_EXHAUSTED",
    );
  }

  let reservedEvent: IEvent | null = null;
  if (attendeesCount > 0) {
    reservedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        $expr: {
          $or: [
            { $eq: [{ $ifNull: ["$capacity.maxGuests", 0] }, 0] },
            {
              $lte: [
                {
                  $add: [
                    { $ifNull: ["$counters.attendees", 0] },
                    attendeesCount,
                  ],
                },
                "$capacity.maxGuests",
              ],
            },
          ],
        },
      },
      { $inc: { "counters.attendees": attendeesCount } },
      { new: true },
    ).lean<IEvent>();
  }

  if (attendeesCount > 0 && !reservedEvent) {
    await InvitationCampaign.updateOne(
      { _id: campaign._id },
      { $inc: { usedAllocations: -1 } },
    );
    throw new RegistrationError(
      "The event has reached capacity.",
      409,
      "EVENT_FULL",
    );
  }

  let created: CreatedAttendees;
  try {
    created = await createAttendees(
      event,
      campaign._id as Types.ObjectId,
      campaign.kind === "individual" ? "individual" : "private_shared",
      campaign.invitationCategory,
      input,
      rsvpStatus,
      approvalStatus,
      rsvpStatus === "accepted" && !isManual,
    );
  } catch (error) {
    await InvitationCampaign.updateOne(
      { _id: campaign._id },
      { $inc: { usedAllocations: -1 } },
    );
    if (attendeesCount > 0) {
      await Event.updateOne(
        { _id: event._id },
        { $inc: { "counters.attendees": -attendeesCount } },
      );
    }
    throw error;
  }

  const countIncrement =
    rsvpStatus === "accepted"
      ? { acceptedCount: 1, pendingCount: isManual ? 1 : 0 }
      : { declinedCount: 1 };

  await InvitationCampaign.updateOne(
    { _id: campaign._id },
    {
      $inc: countIncrement,
      ...(campaign.usedAllocations + 1 >= campaign.totalAllocations
        ? { $set: { status: "exhausted" } }
        : {}),
    },
  );

  await writeAudit({
    eventId: event._id.toString(),
    actorType: "guest",
    action:
      rsvpStatus === "declined"
        ? "guest.declined_invitation"
        : "guest.registered_private",
    targetType: "guest",
    targetId: created.primary._id.toString(),
    metadata: {
      campaignId: campaign._id.toString(),
      attendees: attendeesCount,
      pending: isManual,
    },
    ip: meta.ip,
  });

  return buildOutcome(
    event,
    created,
    isManual && rsvpStatus === "accepted",
    rsvpStatus === "declined",
  );
}

export async function createManualGuest(
  event: IEvent,
  input: {
    fullName: string;
    email: string;
    phone?: string;
    invitationCategory: string;
    plusOnes: { fullName: string; email?: string; phone?: string }[];
  },
  meta: { actorId: string; ip?: string },
): Promise<{ primary: IGuest; attendees: IGuest[]; pins: Record<string, string> }> {
  const plusLimit = allowedPlusOnes(event);
  if (input.plusOnes.length > plusLimit) {
    throw new RegistrationError(
      `This event allows up to ${plusLimit} plus-one${plusLimit === 1 ? "" : "s"}.`,
      422,
      "PLUS_ONE_LIMIT",
    );
  }

  const attendeesCount = 1 + input.plusOnes.length;
  const reserved = await Event.findOneAndUpdate(
    {
      _id: event._id,
      $expr: {
        $or: [
          { $eq: [{ $ifNull: ["$capacity.maxGuests", 0] }, 0] },
          {
            $lte: [
              {
                $add: [{ $ifNull: ["$counters.attendees", 0] }, attendeesCount],
              },
              "$capacity.maxGuests",
            ],
          },
        ],
      },
    },
    { $inc: { "counters.attendees": attendeesCount } },
    { new: true },
  ).lean<IEvent>();

  if (!reserved) {
    throw new RegistrationError("The event has reached capacity.", 409, "EVENT_FULL");
  }

  const pins: Record<string, string> = {};
  try {
    const primaryCreated = await createGuest({
      event,
      campaignId: null,
      invitationType: "individual",
      invitationCategory: input.invitationCategory,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone ?? "",
      customResponses: {},
      rsvpStatus: "accepted",
      approvalStatus: "approved",
      attendeeType: "primary",
      plusOneOf: null,
      issueCredentials: true,
    });
    if (primaryCreated.pin) {
      pins[primaryCreated.guest.guestReference] = primaryCreated.pin;
    }
    const attendees: IGuest[] = [primaryCreated.guest];

    for (const plus of input.plusOnes) {
      const plusCreated = await createGuest({
        event,
        campaignId: null,
        invitationType: "individual",
        invitationCategory: input.invitationCategory,
        fullName: plus.fullName,
        email: plus.email ?? "",
        phone: plus.phone ?? "",
        customResponses: {},
        rsvpStatus: "accepted",
        approvalStatus: "approved",
        attendeeType: "plus_one",
        plusOneOf: primaryCreated.guest._id,
        issueCredentials: true,
      });
      if (plusCreated.pin) {
        pins[plusCreated.guest.guestReference] = plusCreated.pin;
      }
      attendees.push(plusCreated.guest);
    }

    await writeAudit({
      eventId: event._id.toString(),
      actorId: meta.actorId,
      action: "guest.created_manually",
      targetType: "guest",
      targetId: primaryCreated.guest._id.toString(),
      metadata: { attendees: attendeesCount },
      ip: meta.ip,
    });

    return { primary: primaryCreated.guest, attendees, pins };
  } catch (error) {
    await Event.updateOne(
      { _id: event._id },
      { $inc: { "counters.attendees": -attendeesCount } },
    );
    throw error;
  }
}
