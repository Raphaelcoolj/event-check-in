import {
  assertSameOrigin,
  enforceRateLimit,
  getClientIp,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent } from "@/lib/access";
import {
  CheckInError,
  verifyAssistedCheckIn,
} from "@/lib/services/checkin";
import { assistedCheckInSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "checkin-assisted", 60, 5 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;

    const parsed = await readJson(request, assistedCheckInSchema);
    if (parsed.response) return parsed.response;

    const access = await getAccessibleEvent(parsed.data.eventId, auth.user.id);
    if (!access) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const result = await verifyAssistedCheckIn({
      eventId: parsed.data.eventId,
      guestReference: parsed.data.guestReference,
      pin: parsed.data.pin,
      fullName: parsed.data.fullName,
      staffId: auth.user.id,
      ip: getClientIp(request),
    });

    return jsonOk(result);
  } catch (error) {
    if (error instanceof CheckInError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[checkin:assisted]", error);
    return jsonError("Could not verify those details.", 500);
  }
}
