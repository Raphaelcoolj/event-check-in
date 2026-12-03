import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";
import { linkStaffToUser } from "@/lib/staff";
import { allowSignups } from "@/lib/env";
import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
} from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { User } from "@/models/User";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "register", 6, 60 * 60 * 1000);
    if (limited) return limited;

    if (!allowSignups()) {
      return jsonError("New accounts are currently closed.", 403, {
        code: "SIGNUPS_DISABLED",
      });
    }

    const parsed = await readJson(request, registerSchema);
    if (parsed.response) return parsed.response;
    const { name, email, password } = parsed.data;

    await dbConnect();
    const existing = await User.findOne({ email }).select("_id").lean();
    if (existing) {
      return jsonError("An account with this email already exists.", 409, {
        code: "EMAIL_IN_USE",
      });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    await linkStaffToUser(user._id.toString(), email, name);
    await setSessionCookie(user._id.toString(), user.sessionVersion);

    await writeAudit({
      actorId: user._id.toString(),
      action: "account.registered",
      targetType: "user",
      targetId: user._id.toString(),
    });

    return jsonOk(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
        redirectTo: "/dashboard",
      },
      201,
    );
  } catch (error) {
    console.error("[auth/register]", error);
    return jsonError("Could not create your account. Please try again.", 500);
  }
}
