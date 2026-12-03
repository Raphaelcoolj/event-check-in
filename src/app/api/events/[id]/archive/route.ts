import { z } from "zod";
import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getOwnedEvent } from "@/lib/access";
import { archiveEvent } from "@/lib/services/events";

const schema = z.object({ archived: z.boolean() });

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

    const owned = await getOwnedEvent(id, auth.user.id);
    if (!owned) return jsonError("Event not found.", 404);

    const parsed = await readJson(request, schema);
    if (parsed.response) return parsed.response;

    await archiveEvent(id, auth.user.id, parsed.data.archived);
    return jsonOk({ archived: parsed.data.archived });
  } catch (error) {
    console.error("[events:archive]", error);
    return jsonError("Could not archive the event.", 500);
  }
}
