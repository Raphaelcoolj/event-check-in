import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import { dbConnect } from "@/lib/db";
import { Guest } from "@/models/Guest";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { toCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/date";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    await dbConnect();
    const [guests, campaigns] = await Promise.all([
      Guest.find({ eventId: id }).sort({ createdAt: -1 }).lean(),
      InvitationCampaign.find({ eventId: id }).select("campaignName").lean(),
    ]);
    const campaignNames = new Map(
      campaigns.map((campaign) => [
        campaign._id.toString(),
        campaign.campaignName,
      ]),
    );

    const csv = toCsv(
      guests.map((guest) => ({
        "Guest Reference": guest.guestReference,
        Name: guest.fullName,
        Email: guest.email,
        Phone: guest.phone,
        "Invitation Type": guest.invitationType,
        Category: guest.invitationCategory,
        Campaign: guest.campaignId
          ? (campaignNames.get(guest.campaignId.toString()) ?? "")
          : "",
        RSVP: guest.rsvpStatus,
        Approval: guest.approvalStatus,
        Credentials: guest.credentialStatus,
        "Check-in": guest.checkInStatus,
        "Checked in at": guest.checkedInAt
          ? formatDateTime(guest.checkedInAt)
          : "",
        "Attendee type": guest.attendeeType,
        Registered: formatDateTime(guest.createdAt),
      })),
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="guests-${id}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[guests:export]", error);
    return jsonError("Could not export guests.", 500);
  }
}
