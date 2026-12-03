import { jsonError, jsonOk } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { hashToken } from "@/lib/tokens";
import { EventCheckInSession } from "@/models/EventCheckInSession";
import { Event } from "@/models/Event";
import { CheckInError } from "@/lib/services/checkin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventToken: string }> },
) {
  try {
    const { eventToken } = await params;
    await dbConnect();
    const session = await EventCheckInSession.findOne({
      tokenHash: hashToken(eventToken),
      status: "active",
    }).lean();
    if (!session) {
      throw new CheckInError(
        "This check-in link is invalid or has been revoked.",
        404,
        "INVALID_CHECK_IN_LINK",
      );
    }
    const event = await Event.findById(session.eventId)
      .select("name date startTime timezone venue status checkInSettings")
      .lean();
    if (!event) {
      throw new CheckInError("This check-in link is invalid.", 404);
    }

    const now = Date.now();
    const opensAt = session.opensAt ?? event.checkInSettings?.opensAt ?? null;
    const closesAt = session.closesAt ?? event.checkInSettings?.closesAt ?? null;
    const open =
      event.checkInSettings?.enabled !== false &&
      ["published", "private"].includes(event.status) &&
      (!opensAt || new Date(opensAt).getTime() <= now) &&
      (!closesAt || new Date(closesAt).getTime() > now);

    return jsonOk({
      event: {
        name: event.name,
        date: event.date,
        startTime: event.startTime,
        timezone: event.timezone,
        venueName: event.venue?.name ?? "",
        venueAddress: event.venue?.address ?? "",
      },
      open,
      opensAt,
      closesAt,
    });
  } catch (error) {
    if (error instanceof CheckInError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[checkin:context]", error);
    return jsonError("Could not load the check-in page.", 500);
  }
}
