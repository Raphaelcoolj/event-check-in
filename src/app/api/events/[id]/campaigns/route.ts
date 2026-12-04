import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import {
  CampaignError,
  campaignPath,
  campaignUrlFromRecord,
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
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    await dbConnect();
    const campaigns = await InvitationCampaign.find({ eventId: id })
      .select("+tokenEncrypted")
      .sort({ createdAt: -1 })
      .lean();

    return jsonOk({
      campaigns: campaigns.map((campaign) => {
        const { tokenHash: _tokenHash, tokenEncrypted, ...rest } = campaign;
        return {
          ...rest,
          url: campaignUrlFromRecord({ tokenEncrypted }),
        };
      }),
    });
  } catch (error) {
    console.error("[campaigns:list]", error);
    return jsonError("Could not load campaigns.", 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "campaign-create", 60, 60 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, campaignCreateSchema);
    if (parsed.response) return parsed.response;

    const { campaign, token } = await createCampaign(
      access.event,
      auth.user.id,
      parsed.data,
    );

    return jsonOk(
      {
        campaign: {
          id: campaign._id.toString(),
          campaignName: campaign.campaignName,
          kind: campaign.kind,
          totalAllocations: campaign.totalAllocations,
          status: campaign.status,
        },
        url: campaignPath(token, getAppUrl()),
      },
      201,
    );
  } catch (error) {
    if (error instanceof CampaignError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[campaigns:create]", error);
    return jsonError("Could not create the invitation.", 500);
  }
}
