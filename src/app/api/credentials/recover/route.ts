import {
  assertSameOrigin,
  enforceRateLimit,
  getClientIp,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { regeneratePinForGuest } from "@/lib/services/credentials";
import { writeAudit } from "@/lib/audit";
import { credentialRecoverSchema } from "@/lib/validation";
import { Guest } from "@/models/Guest";
import { Event } from "@/models/Event";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "credential-recover", 8, 60 * 60 * 1000);
    if (limited) return limited;

    const parsed = await readJson(request, credentialRecoverSchema);
    if (parsed.response) return parsed.response;

    await dbConnect();
    const guest = await Guest.findOne({
      email: parsed.data.email,
      guestReference: parsed.data.guestReference.trim().toUpperCase(),
    }).lean();

    if (!guest) {
      return jsonError(
        "We could not find a credential matching those details.",
        404,
        { code: "CREDENTIAL_NOT_FOUND" },
      );
    }

    if (guest.rsvpStatus === "revoked" || guest.rsvpStatus === "declined") {
      return jsonError(
        "These credentials are no longer active. Contact the event organiser.",
        403,
        { code: "CREDENTIAL_REVOKED" },
      );
    }
    if (guest.approvalStatus === "pending") {
      return jsonError(
        "Your registration is still awaiting approval. Try again once approved.",
        403,
        { code: "PENDING_APPROVAL" },
      );
    }
    if (guest.approvalStatus !== "approved") {
      return jsonError(
        "This registration is not approved for entry.",
        403,
        { code: "NOT_APPROVED" },
      );
    }

    const event = await Event.findById(guest.eventId)
      .select("name date startTime timezone venue status")
      .lean();
    if (!event || !["published", "private"].includes(event.status)) {
      return jsonError(
        "Credential recovery is unavailable for this event.",
        403,
        { code: "EVENT_NOT_OPEN" },
      );
    }

    const emailLimit = enforceRateLimit(
      request,
      "credential-recover-target",
      4,
      60 * 60 * 1000,
      guest._id.toString(),
    );
    if (emailLimit) return emailLimit;

    const { pin } = await regeneratePinForGuest(guest._id.toString());

    await writeAudit({
      eventId: guest.eventId.toString(),
      actorType: "guest",
      action: "credentials.recovered",
      targetType: "guest",
      targetId: guest._id.toString(),
      ip: getClientIp(request),
    });

    return jsonOk({
      guestName: guest.fullName,
      guestReference: guest.guestReference,
      pin,
      event: {
        name: event.name,
        date: event.date,
        startTime: event.startTime,
        timezone: event.timezone,
        venueName: event.venue?.name ?? "",
      },
    });
  } catch (error) {
    console.error("[credentials:recover]", error);
    return jsonError("Could not recover your credentials.", 500);
  }
}
