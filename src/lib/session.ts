import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret, isProduction } from "@/lib/env";

export const SESSION_COOKIE = "ea_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type SessionPayload = {
  sub: string;
  sv: number;
  purpose: "session";
};

export async function signSessionToken(userId: string, sessionVersion: number) {
  return new SignJWT({ sv: sessionVersion, purpose: "session" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getAuthSecret());
}

export async function readSessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== "session" || !payload.sub) return null;
    return {
      sub: String(payload.sub),
      sv: Number(payload.sv ?? 0),
      purpose: "session",
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, sessionVersion: number) {
  const token = await signSessionToken(userId, sessionVersion);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
