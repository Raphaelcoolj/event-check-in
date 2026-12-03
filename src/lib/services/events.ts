import type { z } from "zod";
import { dbConnect } from "@/lib/db";
import { generateSlug } from "@/lib/tokens";
import type { eventInputSchema, eventUpdateSchema } from "@/lib/validation";
import { Event, type IEvent } from "@/models/Event";
import { Guest } from "@/models/Guest";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { CheckIn } from "@/models/CheckIn";
import { EventCheckInSession } from "@/models/EventCheckInSession";
import { EventStaff } from "@/models/EventStaff";
import { writeAudit } from "@/lib/audit";
import type { EventStatus } from "@/lib/constants";
import { Types } from "mongoose";

export type EventInput = z.infer<typeof eventInputSchema>;
export type EventUpdateInput = z.infer<typeof eventUpdateSchema>;

async function uniqueSlug(name: string): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const slug = generateSlug(name);
    const exists = await Event.exists({ slug });
    if (!exists) return slug;
  }
  return `${generateSlug(name)}-${Date.now().toString(36)}`;
}

function mapInput(input: EventInput) {
  return {
    name: input.name,
    description: input.description ?? "",
    category: input.category,
    coverImage: input.coverImageUrl
      ? {
          secureUrl: input.coverImageUrl,
          publicId: input.coverImagePublicId || undefined,
        }
      : null,
    logo: input.logoUrl
      ? {
          secureUrl: input.logoUrl,
          publicId: input.logoPublicId || undefined,
        }
      : null,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    timezone: input.timezone,
    venue: {
      name: input.venueName,
      address: input.venueAddress,
      instructions: input.venueInstructions ?? "",
    },
    capacity: {
      maxGuests: input.maxGuests,
      maxPlusOnes: input.maxPlusOnes,
      registrationAllocation: input.registrationAllocation,
      invitationAllocation: input.invitationAllocation,
    },
    visibility: input.visibility,
    status: (input.status ?? "draft") as EventStatus,
    registrationSettings: {
      publicEnabled: input.registrationSettings.publicEnabled,
      privateEnabled: input.registrationSettings.privateEnabled,
      approvalMode: input.registrationSettings.approvalMode,
      deadline: input.registrationSettings.deadline ?? null,
      waitlistEnabled: input.registrationSettings.waitlistEnabled,
      maxRegistrations: input.registrationSettings.maxRegistrations,
      plusOnesAllowed: input.registrationSettings.plusOnesAllowed,
      customFormFields: input.registrationSettings.customFormFields
        .slice()
        .sort((a, b) => a.order - b.order),
    },
    checkInSettings: {
      enabled: input.checkInSettings.enabled,
      opensAt: input.checkInSettings.opensAt ?? null,
      closesAt: input.checkInSettings.closesAt ?? null,
    },
    branding: {
      accentColor: input.branding.accentColor,
      tagline: input.branding.tagline ?? "",
    },
  };
}

export async function createEvent(
  ownerId: string,
  input: EventInput,
): Promise<IEvent> {
  await dbConnect();
  const slug = await uniqueSlug(input.name);
  const event = await Event.create({
    ownerId,
    slug,
    ...mapInput(input),
    counters: { publicRegistrations: 0, attendees: 0 },
  });

  await writeAudit({
    eventId: event._id.toString(),
    actorId: ownerId,
    action: "event.created",
    targetType: "event",
    targetId: event._id.toString(),
    metadata: { name: event.name },
  });

  return event.toObject();
}

export async function updateEvent(
  eventId: string,
  ownerId: string,
  input: EventUpdateInput,
): Promise<IEvent> {
  await dbConnect();
  const event = await Event.findOne({ _id: eventId, ownerId });
  if (!event) throw new Error("Event not found.");

  if (input.name !== undefined) event.name = input.name;
  if (input.description !== undefined) event.description = input.description;
  if (input.category !== undefined) event.category = input.category;
  if (input.coverImageUrl !== undefined) {
    event.coverImage = input.coverImageUrl
      ? {
          secureUrl: input.coverImageUrl,
          publicId: input.coverImagePublicId || undefined,
        }
      : null;
  }
  if (input.logoUrl !== undefined) {
    event.logo = input.logoUrl
      ? { secureUrl: input.logoUrl, publicId: input.logoPublicId || undefined }
      : null;
  }
  if (input.date !== undefined) event.date = input.date;
  if (input.startTime !== undefined) event.startTime = input.startTime;
  if (input.endTime !== undefined) event.endTime = input.endTime;
  if (input.timezone !== undefined) event.timezone = input.timezone;
  if (input.venueName !== undefined) event.venue.name = input.venueName;
  if (input.venueAddress !== undefined) event.venue.address = input.venueAddress;
  if (input.venueInstructions !== undefined) {
    event.venue.instructions = input.venueInstructions;
  }
  if (input.maxGuests !== undefined) event.capacity.maxGuests = input.maxGuests;
  if (input.maxPlusOnes !== undefined) {
    event.capacity.maxPlusOnes = input.maxPlusOnes;
  }
  if (input.registrationAllocation !== undefined) {
    event.capacity.registrationAllocation = input.registrationAllocation;
  }
  if (input.invitationAllocation !== undefined) {
    event.capacity.invitationAllocation = input.invitationAllocation;
  }
  if (input.visibility !== undefined) event.visibility = input.visibility;
  if (input.status !== undefined) event.status = input.status;
  if (input.registrationSettings) {
    const settings = input.registrationSettings;
    event.registrationSettings.publicEnabled = settings.publicEnabled;
    event.registrationSettings.privateEnabled = settings.privateEnabled;
    event.registrationSettings.approvalMode = settings.approvalMode;
    event.registrationSettings.deadline = settings.deadline ?? null;
    event.registrationSettings.waitlistEnabled = settings.waitlistEnabled;
    event.registrationSettings.maxRegistrations = settings.maxRegistrations;
    event.registrationSettings.plusOnesAllowed = settings.plusOnesAllowed;
    event.registrationSettings.customFormFields = settings.customFormFields
      .slice()
      .sort((a, b) => a.order - b.order);
  }
  if (input.checkInSettings) {
    const { enabled, opensAt, closesAt } = input.checkInSettings;
    event.checkInSettings.enabled = enabled;
    event.checkInSettings.opensAt = opensAt ?? null;
    event.checkInSettings.closesAt = closesAt ?? null;
  }
  if (input.branding) {
    event.branding.accentColor = input.branding.accentColor;
    event.branding.tagline = input.branding.tagline ?? "";
  }

  await event.save();

  await writeAudit({
    eventId: event._id.toString(),
    actorId: ownerId,
    action: "event.updated",
    targetType: "event",
    targetId: event._id.toString(),
  });

  return event.toObject();
}

export async function setEventStatus(
  eventId: string,
  ownerId: string,
  status: EventStatus,
  actorId: string,
): Promise<IEvent> {
  await dbConnect();
  const event = await Event.findOneAndUpdate(
    { _id: eventId, ownerId },
    {
      $set: {
        status,
        ...(status === "private" ? { visibility: "private" } : {}),
        ...(status === "published" ? { "checkInSettings.enabled": true } : {}),
      },
    },
    { new: true },
  );
  if (!event) throw new Error("Event not found.");
  await writeAudit({
    eventId: event._id.toString(),
    actorId,
    action: `event.status_${status}`,
    targetType: "event",
    targetId: event._id.toString(),
  });
  return event.toObject();
}

export async function duplicateEvent(
  eventId: string,
  ownerId: string,
): Promise<IEvent> {
  await dbConnect();
  const source = await Event.findOne({ _id: eventId, ownerId }).lean<IEvent>();
  if (!source) throw new Error("Event not found.");

  const slug = await uniqueSlug(`${source.name} copy`);
  const copy = await Event.create({
    ownerId,
    name: `${source.name} (Copy)`,
    slug,
    description: source.description,
    category: source.category,
    coverImage: source.coverImage,
    logo: source.logo,
    date: source.date,
    startTime: source.startTime,
    endTime: source.endTime,
    timezone: source.timezone,
    venue: source.venue,
    capacity: source.capacity,
    visibility: source.visibility,
    status: "draft",
    registrationSettings: source.registrationSettings,
    checkInSettings: source.checkInSettings,
    branding: source.branding,
    counters: { publicRegistrations: 0, attendees: 0 },
  });

  await writeAudit({
    eventId: copy._id.toString(),
    actorId: ownerId,
    action: "event.duplicated",
    targetType: "event",
    targetId: copy._id.toString(),
    metadata: { sourceEventId: eventId },
  });

  return copy.toObject();
}

export async function archiveEvent(
  eventId: string,
  ownerId: string,
  archived: boolean,
): Promise<void> {
  await dbConnect();
  await Event.updateOne(
    { _id: eventId, ownerId },
    { $set: { archivedAt: archived ? new Date() : null } },
  );
  await writeAudit({
    eventId,
    actorId: ownerId,
    action: archived ? "event.archived" : "event.unarchived",
    targetType: "event",
    targetId: eventId,
  });
}

export async function deleteEventCascade(
  eventId: string,
  ownerId: string,
): Promise<void> {
  await dbConnect();
  const event = await Event.findOne({ _id: eventId, ownerId }).lean();
  if (!event) return;

  await Promise.all([
    Guest.deleteMany({ eventId }),
    InvitationCampaign.deleteMany({ eventId }),
    CheckIn.deleteMany({ eventId }),
    EventCheckInSession.deleteMany({ eventId }),
    EventStaff.deleteMany({ eventId }),
  ]);
  await Event.deleteOne({ _id: eventId, ownerId });

  await writeAudit({
    eventId,
    actorId: ownerId,
    action: "event.deleted",
    targetType: "event",
    targetId: eventId,
    metadata: { name: event.name },
  });
}

export async function countCampaignAllocation(eventId: string): Promise<number> {
  await dbConnect();
  const result = await InvitationCampaign.aggregate<{ total: number }>([
    { $match: { eventId: new Types.ObjectId(eventId) } },
    { $group: { _id: null, total: { $sum: "$totalAllocations" } } },
    { $project: { _id: 0, total: 1 } },
  ]);
  return result[0]?.total ?? 0;
}
