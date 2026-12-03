import { jsonError, jsonOk, requireApiUser } from "@/lib/api";
import { getAccessibleEvent } from "@/lib/access";
import { getEventAnalytics } from "@/lib/services/analytics";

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

    const analytics = await getEventAnalytics(id);
    return jsonOk({ analytics });
  } catch (error) {
    console.error("[analytics:event]", error);
    return jsonError("Could not load analytics.", 500);
  }
}
