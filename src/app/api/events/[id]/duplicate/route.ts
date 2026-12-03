import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  requireApiUser,
} from "@/lib/api";
import { getOwnedEvent } from "@/lib/access";
import { duplicateEvent } from "@/lib/services/events";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "event-duplicate", 20, 60 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const owned = await getOwnedEvent(id, auth.user.id);
    if (!owned) return jsonError("Event not found.", 404);

    const copy = await duplicateEvent(id, auth.user.id);
    return jsonOk(
      {
        event: { id: copy._id.toString(), name: copy.name },
        redirectTo: `/dashboard/events/${copy._id.toString()}/settings`,
      },
      201,
    );
  } catch (error) {
    console.error("[events:duplicate]", error);
    return jsonError("Could not duplicate the event.", 500);
  }
}
