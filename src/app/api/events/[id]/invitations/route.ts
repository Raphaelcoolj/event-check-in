import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import {
  CampaignError,
  campaignPath,
  createCampaign,
} from "@/lib/services/campaigns";
import { getAppUrl } from "@/lib/env";
import { campaignCreateSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { InvitationCampaign } from "@/models/InvitationCampaign";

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
    const campaigns = await InvitationCampaign.find({
      eventId: id,
      kind: "individual",
    })
      .sort({ createdAt: -1 })
      .lean();

    return jsonOk({
      invitations: campaigns.map((campaign) => ({
        ...campaign,
        tokenHash: undefined,
      })),
    });
  } catch (error) {
    console.error("[invitations:list]", error);
    return jsonError("Could not load invitations.", 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, campaignCreateSchema);
    if (parsed.response) return parsed.response;

    const { campaign, token } = await createCampaign(access.event, auth.user.id, {
      ...parsed.data,
      kind: "individual",
      totalAllocations: 1,
    });

    return jsonOk(
      {
        invitation: {
          id: campaign._id.toString(),
          campaignName: campaign.campaignName,
        },
        url: campaignPath(token, getAppUrl()),
      },
      201,
    );
  } catch (error) {
    if (error instanceof CampaignError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[invitations:create]", error);
    return jsonError("Could not create the invitation.", 500);
  }
}
