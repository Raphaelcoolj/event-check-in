import { Types } from "mongoose";
import { writeAudit } from "@/lib/audit";
import { regeneratePinForGuest } from "@/lib/services/credentials";
import { Guest, type IGuest } from "@/models/Guest";
import { Event } from "@/models/Event";

export class GuestActionError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "GUEST_ACTION_ERROR") {
    super(message);
    this.name = "GuestActionError";
    this.status = status;
    this.code = code;
  }
}

async function loadGuestAndGroup(guestId: string): Promise<{
  guest: IGuest;
  group: IGuest[];
}> {
  if (!Types.ObjectId.isValid(guestId)) {
    throw new GuestActionError("Guest not found.", 404, "GUEST_NOT_FOUND");
  }
  const guest = await Guest.findById(guestId).lean<IGuest>();
  if (!guest) {
    throw new GuestActionError("Guest not found.", 404, "GUEST_NOT_FOUND");
  }
  const group = guest.attendeeType === "primary"
    ? await Guest.find({
        eventId: guest.eventId,
        $or: [{ _id: guest._id }, { plusOneOf: guest._id }],
      }).lean<IGuest[]>()
    : [guest];
  return { guest, group };
}

async function decrementAttendanceCapacity(
  eventId: Types.ObjectId,
  guest: IGuest,
  count: number,
) {
  await Event.updateOne({ _id: eventId }, [
    {
      $set: {
        "counters.attendees": {
          $max: [
            0,
            { $subtract: [{ $ifNull: ["$counters.attendees", 0] }, count] },
          ],
        },
        ...(guest.invitationType === "public"
          ? {
              "counters.publicRegistrations": {
                $max: [
                  0,
                  {
                    $subtract: [
                      { $ifNull: ["$counters.publicRegistrations", 0] },
                      1,
                    ],
                  },
                ],
              },
            }
          : {}),
      },
    },
  ]);
}

export async function approveGuest(
  guestId: string,
  actorId: string,
  ip?: string,
): Promise<{ pin?: string; guestReference: string }> {
  const { guest } = await loadGuestAndGroup(guestId);
  if (guest.rsvpStatus === "revoked") {
    throw new GuestActionError(
      "This guest has been revoked and cannot be approved.",
      409,
      "GUEST_REVOKED",
    );
  }
  if (guest.checkInStatus === "checked_in") {
    throw new GuestActionError(
      "Attendance is already recorded for this guest.",
      409,
      "ALREADY_CHECKED_IN",
    );
  }

  let pin: string | undefined;
  if (guest.credentialVersion === 0 || !guest.credentialIssuedAt) {
    const regenerated = await regeneratePinForGuest(guest._id.toString());
    pin = regenerated.pin;
  }

  await Guest.updateOne(
    { _id: guest._id },
    {
      $set: {
        rsvpStatus: "accepted",
        approvalStatus: "approved",
        credentialStatus: "active",
        credentialIssuedAt: new Date(),
      },
    },
  );

  await writeAudit({
    eventId: guest.eventId.toString(),
    actorId,
    action: "guest.approved",
    targetType: "guest",
    targetId: guest._id.toString(),
    ip,
  });

  return { pin, guestReference: guest.guestReference };
}

export async function rejectGuest(
  guestId: string,
  actorId: string,
  ip?: string,
): Promise<void> {
  const { guest, group } = await loadGuestAndGroup(guestId);
  await Guest.updateMany(
    { _id: { $in: group.map((row) => row._id) } },
    {
      $set: {
        rsvpStatus: "revoked",
        approvalStatus: "rejected",
        credentialStatus: "revoked",
        pinHash: null,
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    },
  );
  await decrementAttendanceCapacity(guest.eventId, guest, group.length);
  await writeAudit({
    eventId: guest.eventId.toString(),
    actorId,
    action: "guest.rejected",
    targetType: "guest",
    targetId: guest._id.toString(),
    ip,
  });
}

export async function revokeGuest(
  guestId: string,
  actorId: string,
  ip?: string,
): Promise<void> {
  const { guest, group } = await loadGuestAndGroup(guestId);
  await Guest.updateMany(
    { _id: { $in: group.map((row) => row._id) } },
    {
      $set: {
        rsvpStatus: "revoked",
        credentialStatus: "revoked",
        pinHash: null,
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    },
  );
  await decrementAttendanceCapacity(guest.eventId, guest, group.length);
  await writeAudit({
    eventId: guest.eventId.toString(),
    actorId,
    action: "guest.revoked",
    targetType: "guest",
    targetId: guest._id.toString(),
    ip,
  });
}

export async function regenerateGuestCredentials(
  guestId: string,
  actorId: string,
  ip?: string,
): Promise<{ pin: string; guestReference: string }> {
  const { guest } = await loadGuestAndGroup(guestId);
  if (guest.rsvpStatus === "revoked" || guest.rsvpStatus === "declined") {
    throw new GuestActionError(
      "Credentials cannot be issued for a declined or revoked guest.",
      409,
      "CREDENTIAL_NOT_ISSUABLE",
    );
  }
  if (guest.approvalStatus !== "approved") {
    throw new GuestActionError(
      "Approve this guest before issuing credentials.",
      409,
      "NOT_APPROVED",
    );
  }
  const { pin } = await regeneratePinForGuest(guest._id.toString());
  await Guest.updateOne(
    { _id: guest._id },
    { $set: { credentialStatus: "active", credentialIssuedAt: new Date() } },
  );
  await writeAudit({
    eventId: guest.eventId.toString(),
    actorId,
    action: "guest.credentials_regenerated",
    targetType: "guest",
    targetId: guest._id.toString(),
    ip,
  });
  return { pin, guestReference: guest.guestReference };
}
