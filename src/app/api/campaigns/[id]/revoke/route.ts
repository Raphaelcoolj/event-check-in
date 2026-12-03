import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  requireApiUser,
} from "@/lib/api";
import { revokeCampaign } from "@/lib/services/campaigns";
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
    if ("error" in found) return jsonError("Invitation not found.", 404);

    await revokeCampaign(found.campaign, auth.user.id);
    return jsonOk({ status: "revoked" });
  } catch (error) {
    console.error("[campaigns:revoke]", error);
    return jsonError("Could not revoke the invitation.", 500);
  }
}
