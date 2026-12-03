import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { hashToken } from "@/lib/tokens";
import { resetPasswordSchema } from "@/lib/validation";
import { PasswordResetToken } from "@/models/PasswordResetToken";
import { User } from "@/models/User";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "reset-password", 10, 60 * 60 * 1000);
    if (limited) return limited;

    const parsed = await readJson(request, resetPasswordSchema);
    if (parsed.response) return parsed.response;
    const { token, password } = parsed.data;

    await dbConnect();
    const reset = await PasswordResetToken.findOne({
      tokenHash: hashToken(token),
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!reset) {
      return jsonError(
        "This reset link is invalid or has expired.",
        400,
        { code: "INVALID_RESET_TOKEN" },
      );
    }

    const passwordHash = await hashPassword(password);
    await User.updateOne(
      { _id: reset.userId },
      { $set: { passwordHash }, $inc: { sessionVersion: 1 } },
    );
    await PasswordResetToken.updateOne(
      { _id: reset._id },
      { $set: { usedAt: new Date() } },
    );
    await PasswordResetToken.deleteMany({
      userId: reset.userId,
      _id: { $ne: reset._id },
    });

    await writeAudit({
      actorId: reset.userId.toString(),
      action: "account.password_reset",
      targetType: "user",
      targetId: reset.userId.toString(),
    });

    return jsonOk({
      message: "Password updated. You can now sign in.",
      redirectTo: "/login",
    });
  } catch (error) {
    console.error("[auth/reset-password]", error);
    return jsonError("Could not reset your password. Please try again.", 500);
  }
}
