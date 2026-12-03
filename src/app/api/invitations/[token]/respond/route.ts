import {
  assertSameOrigin,
  enforceRateLimit,
  getClientIp,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import {
  RegistrationError,
  registerForCampaign,
} from "@/lib/services/registration";
import { registrationSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const { token } = await params;
    const limited = enforceRateLimit(
      request,
      "invitation-respond",
      24,
      10 * 60 * 1000,
      token.slice(0, 16),
    );
    if (limited) return limited;

    const parsed = await readJson(request, registrationSchema);
    if (parsed.response) return parsed.response;

    const outcome = await registerForCampaign(token, parsed.data, {
      ip: getClientIp(request),
    });
    return jsonOk({ registration: outcome }, 201);
  } catch (error) {
    if (error instanceof RegistrationError) {
      return jsonError(error.message, error.status, {
        code: error.code,
        details: error.details,
      });
    }
    console.error("[invitation:respond]", error);
    return jsonError("Could not complete your response.", 500);
  }
}
