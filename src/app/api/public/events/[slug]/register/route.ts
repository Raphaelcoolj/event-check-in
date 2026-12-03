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
  registerForPublicEvent,
} from "@/lib/services/registration";
import { registrationSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const { slug } = await params;
    const limited = enforceRateLimit(
      request,
      "public-register",
      24,
      10 * 60 * 1000,
      slug,
    );
    if (limited) return limited;

    const parsed = await readJson(request, registrationSchema);
    if (parsed.response) return parsed.response;

    const outcome = await registerForPublicEvent(slug, parsed.data, {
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
    console.error("[public:register]", error);
    return jsonError("Could not complete your registration.", 500);
  }
}
