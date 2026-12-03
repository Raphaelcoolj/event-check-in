import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent } from "@/lib/access";
import { staffUpdateSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { EventStaff } from "@/models/EventStaff";
import { writeAudit } from "@/lib/audit";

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
    const staff = await EventStaff.findById(id);
    if (!staff) return jsonError("Staff member not found.", 404);

    const access = await getAccessibleEvent(
      staff.eventId.toString(),
      auth.user.id,
    );
    if (!access || access.role !== "owner") {
      return jsonError("Staff member not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, staffUpdateSchema);
    if (parsed.response) return parsed.response;

    if (parsed.data.role) staff.role = parsed.data.role;
    if (parsed.data.status) {
      staff.status = parsed.data.status;
      if (parsed.data.status === "active") staff.acceptedAt = new Date();
    }
    await staff.save();

    await writeAudit({
      eventId: staff.eventId.toString(),
      actorId: auth.user.id,
      action: "staff.updated",
      targetType: "event_staff",
      targetId: staff._id.toString(),
      metadata: { role: staff.role, status: staff.status },
    });

    return jsonOk({
      staff: {
        id: staff._id.toString(),
        role: staff.role,
        status: staff.status,
      },
    });
  } catch (error) {
    console.error("[staff:update]", error);
    return jsonError("Could not update the staff member.", 500);
  }
}
