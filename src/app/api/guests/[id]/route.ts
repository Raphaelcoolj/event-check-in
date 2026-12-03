import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
  getClientIp,
} from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import {
  GuestActionError,
  approveGuest,
  rejectGuest,
  regenerateGuestCredentials,
  revokeGuest,
} from "@/lib/services/guests";
import { guestActionSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { Guest } from "@/models/Guest";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    await dbConnect();
    const guest = await Guest.findById(id).lean();
    if (!guest) return jsonError("Guest not found.", 404);

    const access = await getAccessibleEvent(
      guest.eventId.toString(),
      auth.user.id,
    );
    if (!access) return jsonError("Guest not found.", 404);

    return jsonOk({ guest, role: access.role });
  } catch (error) {
    console.error("[guests:get]", error);
    return jsonError("Could not load the guest.", 500);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    await dbConnect();
    const guest = await Guest.findById(id).lean();
    if (!guest) return jsonError("Guest not found.", 404);

    const access = await getAccessibleEvent(
      guest.eventId.toString(),
      auth.user.id,
    );
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Guest not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, guestActionSchema);
    if (parsed.response) return parsed.response;
    const ip = getClientIp(request);

    switch (parsed.data.action) {
      case "approve": {
        const result = await approveGuest(id, auth.user.id, ip);
        return jsonOk({
          action: "approve",
          guestReference: result.guestReference,
          pin: result.pin,
        });
      }
      case "reject":
        await rejectGuest(id, auth.user.id, ip);
        return jsonOk({ action: "reject" });
      case "revoke":
        await revokeGuest(id, auth.user.id, ip);
        return jsonOk({ action: "revoke" });
      case "regenerate": {
        const result = await regenerateGuestCredentials(id, auth.user.id, ip);
        return jsonOk({ action: "regenerate", ...result });
      }
      default:
        return jsonError("Unsupported action.", 400);
    }
  } catch (error) {
    if (error instanceof GuestActionError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[guests:action]", error);
    return jsonError("Could not update the guest.", 500);
  }
}
