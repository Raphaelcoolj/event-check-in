import { jsonError, jsonOk } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { hashToken } from "@/lib/tokens";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { Event } from "@/models/Event";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    await dbConnect();
    const campaign = await InvitationCampaign.findOne({
      tokenHash: hashToken(token),
    }).lean();
    if (!campaign) return jsonError("Invitation not found.", 404);

    const event = await Event.findById(campaign.eventId).lean();
    if (!event || !["published", "private"].includes(event.status)) {
      return jsonError("This invitation is not available.", 403);
    }

    const expired =
      campaign.expiresAt && new Date(campaign.expiresAt).getTime() <= Date.now();
    const exhausted = campaign.usedAllocations >= campaign.totalAllocations;

    return jsonOk({
      invitation: {
        campaignName: campaign.campaignName,
        kind: campaign.kind,
        message: campaign.message,
        category: campaign.invitationCategory,
        recipient:
          campaign.kind === "individual"
            ? {
                name: campaign.recipient?.name ?? "",
                email: campaign.recipient?.email ?? "",
              }
            : null,
        status:
          campaign.status === "revoked"
            ? "revoked"
            : expired
              ? "expired"
              : exhausted
                ? "exhausted"
                : campaign.status,
        plusOnesAllowed: Math.min(
          campaign.plusOnesAllowed,
          event.registrationSettings.plusOnesAllowed,
          event.capacity.maxPlusOnes,
        ),
      },
      event: {
        name: event.name,
        slug: event.slug,
        description: event.description,
        category: event.category,
        coverImage: event.coverImage,
        logo: event.logo,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        timezone: event.timezone,
        venue: event.venue,
        branding: event.branding,
        registration: {
          approvalMode: event.registrationSettings.approvalMode,
          customFormFields: event.registrationSettings.customFormFields,
        },
      },
    });
  } catch (error) {
    console.error("[invitation:get]", error);
    return jsonError("Could not load the invitation.", 500);
  }
}
