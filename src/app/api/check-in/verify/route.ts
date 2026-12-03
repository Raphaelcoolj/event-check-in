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
  verifyCheckIn,
} from "@/lib/services/checkin";
import { checkInVerifySchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "checkin-verify", 20, 5 * 60 * 1000);
    if (limited) return limited;

    const parsed = await readJson(request, checkInVerifySchema);
    if (parsed.response) return parsed.response;

    const result = await verifyCheckIn({
      ...parsed.data,
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });
    return jsonOk(result);
  } catch (error) {
    if (error instanceof CheckInError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[checkin:verify]", error);
    return jsonError("Could not verify those details.", 500);
  }
}
