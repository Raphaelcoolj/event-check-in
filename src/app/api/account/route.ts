import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";
import { accountUpdateSchema } from "@/lib/validation";
import { User } from "@/models/User";
import { writeAudit } from "@/lib/audit";

export async function PATCH(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;

    const parsed = await readJson(request, accountUpdateSchema);
    if (parsed.response) return parsed.response;
    const input = parsed.data;

    await dbConnect();
    const user = await User.findById(auth.user.id).select("+passwordHash");
    if (!user) return jsonError("Account not found.", 404);

    if (input.email && input.email !== user.email) {
      const existing = await User.findOne({
        email: input.email,
        _id: { $ne: user._id },
      })
        .select("_id")
        .lean();
      if (existing) {
        return jsonError("That email is already in use.", 409, {
          code: "EMAIL_IN_USE",
        });
      }
    }

    if (input.newPassword || (input.email && input.email !== user.email)) {
      const valid = await verifyPassword(input.currentPassword ?? "", user.passwordHash);
      if (!valid) {
        return jsonError("Current password is incorrect.", 401, {
          code: "INVALID_CURRENT_PASSWORD",
        });
      }
    }

    if (input.name) user.name = input.name;
    if (input.email) user.email = input.email;
    if (input.profileImageUrl !== undefined) {
      user.profileImage = input.profileImageUrl
        ? { secureUrl: input.profileImageUrl }
        : null;
    }
    if (input.newPassword) {
      user.passwordHash = await hashPassword(input.newPassword);
      user.sessionVersion += 1;
    }

    await user.save();
    await setSessionCookie(user._id.toString(), user.sessionVersion);

    await writeAudit({
      actorId: user._id.toString(),
      action: "account.updated",
      targetType: "user",
      targetId: user._id.toString(),
      metadata: {
        passwordChanged: Boolean(input.newPassword),
        emailChanged: Boolean(input.email && input.email !== auth.user.email),
      },
    });

    return jsonOk({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        profileImage: user.profileImage ?? null,
      },
    });
  } catch (error) {
    console.error("[account]", error);
    return jsonError("Could not update your account.", 500);
  }
}
