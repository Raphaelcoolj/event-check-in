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
  assertAllocationAvailable,
  campaignPath,
  createCampaign,
} from "@/lib/services/campaigns";
import { getAppUrl } from "@/lib/env";
import { bulkInvitationSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "bulk-invite", 10, 60 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, bulkInvitationSchema);
    if (parsed.response) return parsed.response;

    await assertAllocationAvailable(access.event, parsed.data.invites.length);
    const appUrl = getAppUrl();
    const results: {
      name: string;
      email: string;
      url: string;
    }[] = [];

    for (const invite of parsed.data.invites) {
      const { token } = await createCampaign(access.event, auth.user.id, {
        kind: "individual",
        campaignName: `${parsed.data.campaignName} — ${invite.fullName}`,
        invitationCategory: parsed.data.invitationCategory,
        totalAllocations: 1,
        plusOnesAllowed: 0,
        expiresAt: null,
        message: parsed.data.message ?? "",
        recipientName: invite.fullName,
        recipientEmail: invite.email ?? "",
        recipientPhone: invite.phone ?? "",
      });
      results.push({
        name: invite.fullName,
        email: invite.email ?? "",
        url: campaignPath(token, appUrl),
      });
    }

    return jsonOk({ invitations: results }, 201);
  } catch (error) {
    if (error instanceof CampaignError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[invitations:bulk]", error);
    return jsonError("Could not create the invitations.", 500);
  }
}
