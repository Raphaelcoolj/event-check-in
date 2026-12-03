import { z } from "zod";
import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getOwnedEvent } from "@/lib/access";
import { setEventStatus } from "@/lib/services/events";
import { EVENT_STATUSES } from "@/lib/constants";

const schema = z.object({ status: z.enum(EVENT_STATUSES) });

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

    const owned = await getOwnedEvent(id, auth.user.id);
    if (!owned) return jsonError("Event not found.", 404);

    const parsed = await readJson(request, schema);
    if (parsed.response) return parsed.response;

    const event = await setEventStatus(
      id,
      auth.user.id,
      parsed.data.status,
      auth.user.id,
    );
    return jsonOk({ status: event.status });
  } catch (error) {
    console.error("[events:status]", error);
    return jsonError("Could not change the event status.", 500);
  }
}
