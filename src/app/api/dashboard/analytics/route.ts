import { jsonError, jsonOk, requireApiUser } from "@/lib/api";
import { getAccountAnalytics } from "@/lib/services/analytics";

export async function GET() {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const analytics = await getAccountAnalytics(auth.user.id);
    return jsonOk({ analytics });
  } catch (error) {
    console.error("[analytics:dashboard]", error);
    return jsonError("Could not load analytics.", 500);
  }
}
