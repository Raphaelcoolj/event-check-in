import { jsonError, jsonOk, requireApiUser } from "@/lib/api";
import { getAccessibleEvent } from "@/lib/access";
import { dbConnect } from "@/lib/db";
import { Guest } from "@/models/Guest";
import { CheckIn } from "@/models/CheckIn";
import { Event } from "@/models/Event";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access) return jsonError("Event not found.", 404);

    await dbConnect();
    const [authorised, checkedIn, recent, event] = await Promise.all([
      Guest.countDocuments({
        eventId: id,
        rsvpStatus: "accepted",
        approvalStatus: "approved",
      }),
      CheckIn.countDocuments({ eventId: id, status: "recorded" }),
      CheckIn.find({ eventId: id, status: "recorded" })
        .sort({ checkedInAt: -1 })
        .limit(12)
        .populate("guestId", "fullName invitationCategory guestReference")
        .lean(),
      Event.findById(id).select("name date checkInSettings").lean(),
    ]);

    return jsonOk({
      event,
      authorised,
      checkedIn,
      yetToArrive: Math.max(0, authorised - checkedIn),
      attendanceRate: authorised > 0 ? (checkedIn / authorised) * 100 : 0,
      recent: recent.map((row) => {
        const guest = row.guestId as unknown as {
          _id: string;
          fullName: string;
          invitationCategory: string;
          guestReference: string;
        } | null;
        return {
          id: row._id.toString(),
          guestName: guest?.fullName ?? "Guest",
          category: guest?.invitationCategory ?? "General",
          guestReference: guest?.guestReference ?? "",
          method: row.checkInMethod,
          checkedInAt: row.checkedInAt,
          staffId: row.staffId ? row.staffId.toString() : null,
        };
      }),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[attendance]", error);
    return jsonError("Could not load attendance.", 500);
  }
}
