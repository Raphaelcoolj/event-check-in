import { z } from "zod";
import {
  assertSameOrigin,
  getClientIp,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import {
  GuestActionError,
  regenerateGuestCredentials,
} from "@/lib/services/guests";
import { dbConnect } from "@/lib/db";
import { Guest } from "@/models/Guest";

const schema = z.object({ guestId: z.string().min(10) });

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;

    const parsed = await readJson(request, schema);
    if (parsed.response) return parsed.response;

    await dbConnect();
    const guest = await Guest.findById(parsed.data.guestId).lean();
    if (!guest) return jsonError("Guest not found.", 404);

    const access = await getAccessibleEvent(
      guest.eventId.toString(),
      auth.user.id,
    );
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Guest not found or you do not have permission.", 404);
    }

    const result = await regenerateGuestCredentials(
      parsed.data.guestId,
      auth.user.id,
      getClientIp(request),
    );
    return jsonOk(result);
  } catch (error) {
    if (error instanceof GuestActionError) {
      return jsonError(error.message, error.status, { code: error.code });
    }
    console.error("[credentials:regenerate]", error);
    return jsonError("Could not regenerate credentials.", 500);
  }
}
