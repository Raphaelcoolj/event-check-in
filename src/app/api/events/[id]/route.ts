import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent, getOwnedEvent } from "@/lib/access";
import { updateEvent, deleteEventCascade } from "@/lib/services/events";
import { eventUpdateSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { Event } from "@/models/Event";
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
    if (!access) return jsonError("Event not found.", 404);

    await dbConnect();
    const event = await Event.findById(id).lean();
    return jsonOk({ event, role: access.role });
  } catch (error) {
    console.error("[events:get]", error);
    return jsonError("Could not load the event.", 500);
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

    const owned = await getOwnedEvent(id, auth.user.id);
    if (!owned) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, eventUpdateSchema);
    if (parsed.response) return parsed.response;

    const event = await updateEvent(id, auth.user.id, parsed.data);
    return jsonOk({
      event: {
        id: event._id.toString(),
        name: event.name,
        slug: event.slug,
        status: event.status,
      },
    });
  } catch (error) {
    console.error("[events:update]", error);
    return jsonError("Could not update the event.", 500);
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

    const owned = await getOwnedEvent(id, auth.user.id);
    if (!owned) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    await deleteEventCascade(id, auth.user.id);
    await writeAudit({
      actorId: auth.user.id,
      action: "event.delete_confirmed",
      targetType: "event",
      targetId: id,
    });

    return jsonOk({ success: true, redirectTo: "/dashboard/events" });
  } catch (error) {
    console.error("[events:delete]", error);
    return jsonError("Could not delete the event.", 500);
  }
}
