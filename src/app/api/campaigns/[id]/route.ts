import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import {
  CampaignError,
  updateCampaign,
} from "@/lib/services/campaigns";
import { getCampaignForActor } from "@/lib/services/campaign-access";
import { campaignUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const found = await getCampaignForActor(id, auth.user.id);
    if ("error" in found) return jsonError("Invitation not found.", 404);

    const parsed = await readJson(request, campaignUpdateSchema);
    if (parsed.response) return parsed.response;

    const campaign = await updateCampaign(found.campaign, auth.user.id, parsed.data);
    return jsonOk({
      campaign: {
        id: campaign._id.toString(),
        totalAllocations: campaign.totalAllocations,
        usedAllocations: campaign.usedAllocations,
        status: campaign.status,
      },
    });
  } catch (error) {
    if (error instanceof CampaignError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[campaigns:update]", error);
    return jsonError("Could not update the invitation.", 500);
  }
}
