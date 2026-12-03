import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { dbConnect } from "@/lib/db";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";
import { User, type IUser } from "@/models/User";

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  profileImage: IUser["profileImage"];
  accountStatus: IUser["accountStatus"];
};

function toSafeUser(user: IUser): SafeUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    profileImage: user.profileImage ?? null,
    accountStatus: user.accountStatus,
  };
}

export const getCurrentUser = cache(async (): Promise<SafeUser | null> => {
  try {
    const jar = await cookies();
    const payload = await readSessionToken(jar.get(SESSION_COOKIE)?.value);
    if (!payload) return null;

    await dbConnect();
    const user = await User.findById(payload.sub)
      .select("name email profileImage accountStatus sessionVersion")
      .lean<IUser>();

    if (!user || user.accountStatus !== "active") return null;
    if ((user.sessionVersion ?? 0) !== payload.sv) return null;

    return toSafeUser(user as IUser);
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function addSessionVersion(userId: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $inc: { sessionVersion: 1 } });
}
