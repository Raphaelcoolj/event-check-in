import { dbConnect } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";
import { linkStaffToUser } from "@/lib/staff";
import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { User } from "@/models/User";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "login", 12, 10 * 60 * 1000);
    if (limited) return limited;

    const parsed = await readJson(request, loginSchema);
    if (parsed.response) return parsed.response;
    const { email, password } = parsed.data;

    const emailLimit = enforceRateLimit(
      request,
      "login-email",
      10,
      10 * 60 * 1000,
      email,
    );
    if (emailLimit) return emailLimit;

    await dbConnect();
    const user = await User.findOne({ email })
      .select("+passwordHash")
      .lean();

    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid || user.accountStatus !== "active") {
      return jsonError("Invalid email or password.", 401, {
        code: "INVALID_CREDENTIALS",
      });
    }

    await linkStaffToUser(user._id.toString(), user.email, user.name);
    await setSessionCookie(user._id.toString(), user.sessionVersion);

    await writeAudit({
      actorId: user._id.toString(),
      action: "account.signed_in",
      targetType: "user",
      targetId: user._id.toString(),
    });

    return jsonOk({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
      redirectTo: "/dashboard",
    });
  } catch (error) {
    console.error("[auth/login]", error);
    return jsonError("Could not sign you in. Please try again.", 500);
  }
}
