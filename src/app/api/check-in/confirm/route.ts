import {
  assertSameOrigin,
  enforceRateLimit,
  getClientIp,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import {
  CheckInError,
  confirmCheckIn,
} from "@/lib/services/checkin";
import { checkInConfirmSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "checkin-confirm", 30, 5 * 60 * 1000);
    if (limited) return limited;

    const parsed = await readJson(request, checkInConfirmSchema);
    if (parsed.response) return parsed.response;

    const result = await confirmCheckIn({
      verificationToken: parsed.data.verificationToken,
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });
    return jsonOk({ attendance: result });
  } catch (error) {
    if (error instanceof CheckInError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[checkin:confirm]", error);
    return jsonError("Could not record attendance.", 500);
  }
}
