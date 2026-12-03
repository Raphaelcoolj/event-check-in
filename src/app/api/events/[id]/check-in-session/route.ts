import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import {
  checkInUrl,
  getActiveCheckInSession,
  readQrToken,
  revokeCheckInSession,
  rotateCheckInSession,
} from "@/lib/services/qr";
import { getAppUrl } from "@/lib/env";
import { createQrDataUrl } from "@/lib/qr";
import { writeAudit } from "@/lib/audit";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const session = await getActiveCheckInSession(id);
    const token = await readQrToken(id);
    if (!session || !token) {
      return jsonOk({ active: Boolean(session), qr: null });
    }

    const url = checkInUrl(token, getAppUrl());
    const qrDataUrl = await createQrDataUrl(url);
    return jsonOk({
      active: true,
      session: {
        opensAt: session.opensAt,
        closesAt: session.closesAt,
        createdAt: session.createdAt,
      },
      url,
      qrDataUrl,
    });
  } catch (error) {
    console.error("[checkin-session:get]", error);
    return jsonError("Could not load the check-in QR.", 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const { token } = await rotateCheckInSession(access.event, auth.user.id);
    const url = checkInUrl(token, getAppUrl());
    const qrDataUrl = await createQrDataUrl(url);

    await writeAudit({
      eventId: id,
      actorId: auth.user.id,
      action: "checkin.qr_generated",
      targetType: "event",
      targetId: id,
    });

    return jsonOk({ active: true, url, qrDataUrl }, 201);
  } catch (error) {
    console.error("[checkin-session:create]", error);
    return jsonError("Could not generate the check-in QR.", 500);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    await revokeCheckInSession(id);
    await writeAudit({
      eventId: id,
      actorId: auth.user.id,
      action: "checkin.qr_revoked",
      targetType: "event",
      targetId: id,
    });
    return jsonOk({ active: false });
  } catch (error) {
    console.error("[checkin-session:revoke]", error);
    return jsonError("Could not revoke the check-in QR.", 500);
  }
}
