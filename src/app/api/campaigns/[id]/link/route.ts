import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  requireApiUser,
} from "@/lib/api";
import { reissueCampaignToken } from "@/lib/services/campaigns";
import { getCampaignForActor } from "@/lib/services/campaign-access";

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

    const found = await getCampaignForActor(id, auth.user.id);
    if ("error" in found) {
      return jsonError("Invitation not found or you do not have permission.", 404);
    }

    const url = await reissueCampaignToken(found.campaign, auth.user.id);
    return jsonOk({ url });
  } catch (error) {
    console.error("[campaigns:link]", error);
    return jsonError("Could not generate a new invitation link.", 500);
  }
}
