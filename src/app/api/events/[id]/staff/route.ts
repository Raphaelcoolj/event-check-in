import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent } from "@/lib/access";
import { staffInviteSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { EventStaff } from "@/models/EventStaff";
import { User } from "@/models/User";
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
    const staff = await EventStaff.find({ eventId: id })
      .sort({ createdAt: -1 })
      .lean();
    return jsonOk({ staff, role: access.role });
  } catch (error) {
    console.error("[staff:list]", error);
    return jsonError("Could not load event staff.", 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "staff-invite", 40, 60 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access) return jsonError("Event not found.", 404);
    if (access.role !== "owner") {
      return jsonError("Only the event owner can manage staff.", 403, {
        code: "OWNER_ONLY",
      });
    }

    const parsed = await readJson(request, staffInviteSchema);
    if (parsed.response) return parsed.response;
    if (parsed.data.email === auth.user.email) {
      return jsonError("You already own this event.", 422);
    }

    await dbConnect();
    const user = await User.findOne({ email: parsed.data.email })
      .select("_id name")
      .lean();

    const staff = await EventStaff.findOneAndUpdate(
      { eventId: id, email: parsed.data.email },
      {
        $set: {
          eventId: id,
          email: parsed.data.email,
          name: parsed.data.name || user?.name || "",
          role: parsed.data.role,
          userId: user?._id ?? null,
          status: user ? "active" : "invited",
          acceptedAt: user ? new Date() : null,
          invitedBy: auth.user.id,
        },
        $setOnInsert: { invitedAt: new Date() },
      },
      { new: true, upsert: true },
    );

    await writeAudit({
      eventId: id,
      actorId: auth.user.id,
      action: "staff.invited",
      targetType: "event_staff",
      targetId: staff._id.toString(),
      metadata: { email: parsed.data.email, role: parsed.data.role },
    });

    return jsonOk(
      {
        staff: {
          id: staff._id.toString(),
          email: staff.email,
          role: staff.role,
          status: staff.status,
        },
      },
      201,
    );
  } catch (error) {
    console.error("[staff:invite]", error);
    return jsonError("Could not invite the staff member.", 500);
  }
}
