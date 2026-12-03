import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret } from "@/lib/env";
import { dbConnect } from "@/lib/db";
import { hashToken } from "@/lib/tokens";
import { verifyPin } from "@/lib/password";
import { namesMatch } from "@/lib/name";
import { writeAudit } from "@/lib/audit";
import { Guest, type IGuest } from "@/models/Guest";
import { Event, type IEvent } from "@/models/Event";
import {
  EventCheckInSession,
  type IEventCheckInSession,
} from "@/models/EventCheckInSession";
import { EventStaff } from "@/models/EventStaff";
import { CheckIn, type ICheckIn } from "@/models/CheckIn";

const MAX_PIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export class CheckInError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "CHECK_IN_ERROR") {
    super(message);
    this.name = "CheckInError";
    this.status = status;
    this.code = code;
  }
}

type VerificationTokenPayload = {
  guestId: string;
  eventId: string;
  sessionId: string | null;
  method: "guest_self_service" | "staff_assisted";
  staffId: string | null;
};

export type VerifyResult = {
  verificationToken: string;
  guest: {
    fullName: string;
    category: string;
    status: string;
    attendeeType: "primary" | "plus_one";
  };
  event: {
    name: string;
    date: string;
    startTime: string;
    timezone: string;
    venueName: string;
    venueAddress: string;
  };
};

function normalizeReference(reference: string): string {
  return reference.trim().toUpperCase().replace(/\s+/g, "");
}

async function signVerificationToken(
  payload: VerificationTokenPayload,
): Promise<string> {
  return new SignJWT({ ...payload, purpose: "checkin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getAuthSecret());
}

async function readVerificationToken(
  token: string,
): Promise<VerificationTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== "checkin") return null;
    if (!payload.guestId || !payload.eventId) return null;
    return {
      guestId: String(payload.guestId),
      eventId: String(payload.eventId),
      sessionId: payload.sessionId ? String(payload.sessionId) : null,
      method:
        payload.method === "staff_assisted" ? "staff_assisted" : "guest_self_service",
      staffId: payload.staffId ? String(payload.staffId) : null,
    };
  } catch {
    return null;
  }
}

function effectiveWindow(
  event: IEvent,
  session?: IEventCheckInSession | null,
): { opensAt: Date | null; closesAt: Date | null } {
  const opens = [event.checkInSettings.opensAt, session?.opensAt]
    .filter((value): value is Date => Boolean(value))
    .map((value) => new Date(value).getTime());
  const closes = [event.checkInSettings.closesAt, session?.closesAt]
    .filter((value): value is Date => Boolean(value))
    .map((value) => new Date(value).getTime());

  return {
    opensAt: opens.length ? new Date(Math.max(...opens)) : null,
    closesAt: closes.length ? new Date(Math.min(...closes)) : null,
  };
}

function assertCheckInWindow(
  event: IEvent,
  session: IEventCheckInSession | null,
  now: Date,
): void {
  if (!event.checkInSettings.enabled) {
    throw new CheckInError(
      "Check-in is not available for this event.",
      403,
      "CHECK_IN_DISABLED",
    );
  }
  if (!["published", "private"].includes(event.status)) {
    throw new CheckInError(
      "Check-in is unavailable for this event.",
      403,
      "CHECK_IN_DISABLED",
    );
  }
  if (session && session.status !== "active") {
    throw new CheckInError(
      "This check-in link has been revoked.",
      403,
      "INVALID_CHECK_IN_LINK",
    );
  }
  const { opensAt, closesAt } = effectiveWindow(event, session);
  if (opensAt && now.getTime() < opensAt.getTime()) {
    throw new CheckInError(
      "Check-in has not opened yet.",
      403,
      "CHECK_IN_NOT_OPEN",
    );
  }
  if (closesAt && now.getTime() > closesAt.getTime()) {
    throw new CheckInError(
      "Check-in is closed.",
      403,
      "CHECK_IN_CLOSED",
    );
  }
}

function hashUserAgent(userAgent: string | null): string | undefined {
  if (!userAgent) return undefined;
  return createHash("sha256").update(userAgent).digest("hex").slice(0, 24);
}

async function verifyGuestForEvent(
  event: IEvent,
  session: IEventCheckInSession | null,
  guestReference: string,
  pin: string,
  fullName: string,
  meta: { ip?: string; userAgent?: string | null; staffId?: string | null },
): Promise<VerifyResult> {
  const now = new Date();
  assertCheckInWindow(event, session, now);

  const normalizedReference = normalizeReference(guestReference);
  const guest = await Guest.findOne({
    eventId: event._id,
    guestReference: normalizedReference,
  })
    .select("+pinHash")
    .lean<IGuest>();

  if (!guest) {
    await writeAudit({
      eventId: event._id.toString(),
      actorType: "guest",
      action: "checkin.reference_not_found",
      targetType: "guest",
      metadata: { reference: normalizedReference },
      ip: meta.ip,
    });
    throw new CheckInError(
      "We could not verify those details.",
      401,
      "VERIFICATION_FAILED",
    );
  }

  if (guest.pinLockedUntil && new Date(guest.pinLockedUntil).getTime() > now.getTime()) {
    const minutes = Math.max(
      1,
      Math.ceil(
        (new Date(guest.pinLockedUntil).getTime() - now.getTime()) / 60000,
      ),
    );
    throw new CheckInError(
      `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      429,
      "PIN_LOCKED",
    );
  }

  const pinValid = await verifyPin(pin, guest.pinHash);
  if (!pinValid) {
    const attempts = (guest.pinFailedAttempts ?? 0) + 1;
    const locked = attempts >= MAX_PIN_ATTEMPTS;
    await Guest.updateOne(
      { _id: guest._id },
      {
        $set: {
          pinFailedAttempts: locked ? 0 : attempts,
          pinLockedUntil: locked
            ? new Date(now.getTime() + LOCK_MINUTES * 60000)
            : null,
        },
      },
    );
    await writeAudit({
      eventId: event._id.toString(),
      actorType: "guest",
      action: "checkin.pin_failed",
      targetType: "guest",
      targetId: guest._id.toString(),
      metadata: { locked, attempts },
      ip: meta.ip,
    });
    if (locked) {
      throw new CheckInError(
        `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.`,
        429,
        "PIN_LOCKED",
      );
    }
    throw new CheckInError(
      "We could not verify those details.",
      401,
      "VERIFICATION_FAILED",
    );
  }

  if (!namesMatch(fullName, guest.fullName)) {
    await writeAudit({
      eventId: event._id.toString(),
      actorType: "guest",
      action: "checkin.name_mismatch",
      targetType: "guest",
      targetId: guest._id.toString(),
      ip: meta.ip,
    });
    throw new CheckInError(
      "Identity details do not match our records.",
      401,
      "NAME_MISMATCH",
    );
  }

  if (guest.rsvpStatus === "declined") {
    throw new CheckInError("Entry is not permitted for this guest.", 403, "DECLINED");
  }
  if (guest.rsvpStatus === "revoked") {
    throw new CheckInError("This invitation has been revoked.", 403, "REVOKED");
  }
  if (guest.rsvpStatus !== "accepted" || guest.approvalStatus !== "approved") {
    throw new CheckInError(
      "This registration is not approved for entry.",
      403,
      "NOT_APPROVED",
    );
  }
  if (guest.credentialStatus !== "active") {
    throw new CheckInError(
      "These credentials are no longer active.",
      403,
      "CREDENTIAL_REVOKED",
    );
  }
  if (guest.checkInStatus === "checked_in") {
    throw new CheckInError(
      "Attendance has already been recorded for this guest.",
      409,
      "ALREADY_CHECKED_IN",
    );
  }

  await Guest.updateOne(
    { _id: guest._id },
    { $set: { pinFailedAttempts: 0, pinLockedUntil: null } },
  );

  const verificationToken = await signVerificationToken({
    guestId: guest._id.toString(),
    eventId: event._id.toString(),
    sessionId: session?._id.toString() ?? null,
    method: meta.staffId ? "staff_assisted" : "guest_self_service",
    staffId: meta.staffId ?? null,
  });

  return {
    verificationToken,
    guest: {
      fullName: guest.fullName,
      category: guest.invitationCategory,
      status: "Eligible for entry",
      attendeeType: guest.attendeeType,
    },
    event: {
      name: event.name,
      date: event.date,
      startTime: event.startTime,
      timezone: event.timezone,
      venueName: event.venue.name,
      venueAddress: event.venue.address,
    },
  };
}

export async function verifyCheckIn(input: {
  eventToken: string;
  guestReference: string;
  pin: string;
  fullName: string;
  ip?: string;
  userAgent?: string | null;
}): Promise<VerifyResult> {
  await dbConnect();
  const tokenHash = hashToken(input.eventToken);
  const session = await EventCheckInSession.findOne({
    tokenHash,
    status: "active",
  }).lean<IEventCheckInSession>();

  if (!session) {
    throw new CheckInError(
      "This check-in link is invalid or has been revoked.",
      404,
      "INVALID_CHECK_IN_LINK",
    );
  }

  const event = await Event.findById(session.eventId).lean<IEvent>();
  if (!event) {
    throw new CheckInError(
      "This check-in link is invalid.",
      404,
      "INVALID_CHECK_IN_LINK",
    );
  }

  return verifyGuestForEvent(
    event,
    session,
    input.guestReference,
    input.pin,
    input.fullName,
    { ip: input.ip, userAgent: input.userAgent },
  );
}

export async function verifyAssistedCheckIn(input: {
  eventId: string;
  guestReference: string;
  pin: string;
  fullName: string;
  staffId: string;
  ip?: string;
}): Promise<VerifyResult> {
  await dbConnect();
  if (!Types.ObjectId.isValid(input.eventId)) {
    throw new CheckInError("Event not found.", 404, "EVENT_NOT_FOUND");
  }
  const event = await Event.findById(input.eventId).lean<IEvent>();
  if (!event) {
    throw new CheckInError("Event not found.", 404, "EVENT_NOT_FOUND");
  }

  const staff = await EventStaff.findOne({
    eventId: event._id,
    userId: input.staffId,
    status: "active",
  }).lean();
  const isOwner = event.ownerId.toString() === input.staffId;
  if (!staff && !isOwner) {
    throw new CheckInError(
      "You do not have check-in access for this event.",
      403,
      "FORBIDDEN",
    );
  }

  return verifyGuestForEvent(
    event,
    null,
    input.guestReference,
    input.pin,
    input.fullName,
    { ip: input.ip, staffId: input.staffId, userAgent: null },
  );
}

export async function confirmCheckIn(input: {
  verificationToken: string;
  ip?: string;
  userAgent?: string | null;
}): Promise<{
  guestName: string;
  eventName: string;
  category: string;
  checkedInAt: Date;
  method: "guest_self_service" | "staff_assisted";
}> {
  await dbConnect();
  const payload = await readVerificationToken(input.verificationToken);
  if (!payload) {
    throw new CheckInError(
      "Your verification has expired. Please verify again.",
      401,
      "VERIFICATION_EXPIRED",
    );
  }

  if (payload.method === "staff_assisted") {
    if (!payload.staffId) {
      throw new CheckInError("Verification is no longer valid.", 401, "INVALID_TOKEN");
    }
    const staff = await EventStaff.findOne({
      eventId: payload.eventId,
      userId: payload.staffId,
      status: "active",
    }).lean();
    const eventDoc = await Event.findById(payload.eventId).select("ownerId").lean<IEvent>();
    const isOwner = eventDoc?.ownerId.toString() === payload.staffId;
    if (!staff && !isOwner) {
      throw new CheckInError(
        "You no longer have check-in access for this event.",
        403,
        "FORBIDDEN",
      );
    }
  }

  const guest = await Guest.findOne({
    _id: payload.guestId,
    eventId: payload.eventId,
  })
    .select("+pinHash")
    .lean<IGuest>();
  const event = await Event.findById(payload.eventId).lean<IEvent>();

  if (!guest || !event) {
    throw new CheckInError("Verification is no longer valid.", 404, "INVALID_TOKEN");
  }

  if (guest.checkInStatus === "checked_in") {
    throw new CheckInError(
      "Attendance has already been recorded for this guest.",
      409,
      "ALREADY_CHECKED_IN",
    );
  }
  if (
    guest.rsvpStatus !== "accepted" ||
    guest.approvalStatus !== "approved" ||
    guest.credentialStatus !== "active"
  ) {
    throw new CheckInError(
      "This guest is not eligible for entry.",
      403,
      "NOT_ELIGIBLE",
    );
  }

  let checkInRecord: ICheckIn;
  try {
    checkInRecord = await CheckIn.create({
      eventId: guest.eventId,
      guestId: guest._id,
      checkInMethod: payload.method,
      checkedInAt: new Date(),
      staffId: payload.staffId ?? null,
      deviceMetadata: {
        userAgentHash: hashUserAgent(input.userAgent ?? null),
        source: payload.sessionId ? "event_qr" : "assisted",
      },
      status: "recorded",
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new CheckInError(
        "Attendance has already been recorded for this guest.",
        409,
        "ALREADY_CHECKED_IN",
      );
    }
    throw error;
  }

  const checkedInAt = new Date();
  const updated = await Guest.findOneAndUpdate(
    {
      _id: guest._id,
      eventId: guest.eventId,
      checkInStatus: "not_checked_in",
      rsvpStatus: "accepted",
      approvalStatus: "approved",
      credentialStatus: "active",
    },
    {
      $set: {
        checkInStatus: "checked_in",
        checkedInAt,
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    },
    { new: true },
  ).lean<IGuest>();

  if (!updated) {
    await CheckIn.deleteOne({ _id: checkInRecord._id });
    throw new CheckInError(
      "Attendance has already been recorded for this guest.",
      409,
      "ALREADY_CHECKED_IN",
    );
  }

  await writeAudit({
    eventId: event._id.toString(),
    actorId: payload.staffId,
    actorType: payload.staffId ? "user" : "guest",
    action:
      payload.method === "staff_assisted"
        ? "attendance.staff_assisted"
        : "attendance.self_service",
    targetType: "guest",
    targetId: guest._id.toString(),
    metadata: { method: payload.method },
    ip: input.ip,
  });

  return {
    guestName: guest.fullName,
    eventName: event.name,
    category: guest.invitationCategory,
    checkedInAt,
    method: payload.method,
  };
}
