import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { allowResetLinkResponse, getAppUrl } from "@/lib/env";
import { generateToken, hashToken } from "@/lib/tokens";
import { forgotPasswordSchema } from "@/lib/validation";
import { PasswordResetToken } from "@/models/PasswordResetToken";
import { User } from "@/models/User";

const GENERIC =
  "If an account exists for that email, a password reset link has been created.";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "forgot-password", 6, 60 * 60 * 1000);
    if (limited) return limited;

    const parsed = await readJson(request, forgotPasswordSchema);
    if (parsed.response) return parsed.response;

    await dbConnect();
    const user = await User.findOne({
      email: parsed.data.email,
      accountStatus: "active",
    })
      .select("_id")
      .lean();

    let resetUrl: string | undefined;
    if (user) {
      const token = generateToken(32);
      await PasswordResetToken.deleteMany({ userId: user._id });
      await PasswordResetToken.create({
        userId: user._id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      if (allowResetLinkResponse()) {
        resetUrl = `${getAppUrl()}/reset-password?token=${token}`;
      }
    }

    return jsonOk({
      message: GENERIC,
      ...(resetUrl ? { resetUrl } : {}),
    });
  } catch (error) {
    console.error("[auth/forgot-password]", error);
    return jsonError("Could not process the request. Please try again.", 500);
  }
}
