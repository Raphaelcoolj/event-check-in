import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret, isProduction } from "@/lib/env";
import { generateToken, hashToken } from "@/lib/tokens";
import { dbConnect } from "@/lib/db";
import {
  EventCheckInSession,
  type IEventCheckInSession,
} from "@/models/EventCheckInSession";
import type { IEvent } from "@/models/Event";

const QR_COOKIE_PREFIX = "ea_qr_";
const QR_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function cookieName(eventId: string): string {
  return `${QR_COOKIE_PREFIX}${eventId}`;
}

export function checkInUrl(token: string, appUrl: string): string {
  return `${appUrl.replace(/\/$/, "")}/check-in/${token}`;
}

export async function getActiveCheckInSession(
  eventId: string,
): Promise<IEventCheckInSession | null> {
  await dbConnect();
  return EventCheckInSession.findOne({ eventId, status: "active" }).lean<IEventCheckInSession>();
}

export async function rotateCheckInSession(
  event: IEvent,
  userId: string,
): Promise<{ token: string; session: IEventCheckInSession }> {
  await dbConnect();
  const token = generateToken(32);
  const tokenHash = hashToken(token);

  await EventCheckInSession.updateMany(
    { eventId: event._id, status: "active" },
    { $set: { status: "revoked", revokedAt: new Date() } },
  );

  const session = await EventCheckInSession.create({
    eventId: event._id,
    tokenHash,
    status: "active",
    opensAt: event.checkInSettings.opensAt ?? null,
    closesAt: event.checkInSettings.closesAt ?? null,
    createdBy: userId,
  });

  await storeQrCookie(event._id.toString(), token);

  return { token, session: session.toObject() };
}

export async function revokeCheckInSession(
  eventId: string,
): Promise<void> {
  await dbConnect();
  await EventCheckInSession.updateMany(
    { eventId, status: "active" },
    { $set: { status: "revoked", revokedAt: new Date() } },
  );
  const jar = await cookies();
  jar.set(cookieName(eventId), "", {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

async function storeQrCookie(eventId: string, token: string) {
  const signed = await new SignJWT({ token, purpose: "qr" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(eventId)
    .setIssuedAt()
    .setExpirationTime(`${QR_COOKIE_MAX_AGE}s`)
    .sign(getAuthSecret());

  const jar = await cookies();
  jar.set(cookieName(eventId), signed, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: QR_COOKIE_MAX_AGE,
  });
}

export async function readQrToken(eventId: string): Promise<string | null> {
  const jar = await cookies();
  const signed = jar.get(cookieName(eventId))?.value;
  if (!signed) return null;
  try {
    const { payload } = await jwtVerify(signed, getAuthSecret(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== "qr" || payload.sub !== eventId) return null;
    return typeof payload.token === "string" ? payload.token : null;
  } catch {
    return null;
  }
}
