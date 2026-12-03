import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { Event, type IEvent } from "@/models/Event";
import { EventStaff, type IEventStaff } from "@/models/EventStaff";

export type EventRole = "owner" | "manager" | "gate_staff";

export function isOwner(event: IEvent, userId: string): boolean {
  return event.ownerId.toString() === userId;
}

export async function getEventRole(
  event: IEvent,
  userId: string,
): Promise<EventRole | null> {
  if (isOwner(event, userId)) return "owner";
  if (!Types.ObjectId.isValid(userId)) return null;
  const staff = await EventStaff.findOne({
    eventId: event._id,
    userId,
    status: "active",
  })
    .select("role")
    .lean<IEventStaff>();
  return staff ? staff.role : null;
}

export async function getAccessibleEvent(
  eventId: string,
  userId: string,
  roles: EventRole[] = ["owner", "manager", "gate_staff"],
): Promise<{ event: IEvent; role: EventRole } | null> {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await dbConnect();
  const event = await Event.findById(eventId).lean<IEvent>();
  if (!event) return null;
  const role = await getEventRole(event, userId);
  if (!role || !roles.includes(role)) return null;
  return { event, role };
}

export async function getOwnedEvent(
  eventId: string,
  userId: string,
): Promise<IEvent | null> {
  if (!Types.ObjectId.isValid(eventId)) return null;
  await dbConnect();
  const event = await Event.findOne({
    _id: eventId,
    ownerId: userId,
  }).lean<IEvent>();
  return event ?? null;
}

export async function getStaffEventIds(userId: string): Promise<Types.ObjectId[]> {
  await dbConnect();
  const staff = await EventStaff.find({ userId, status: "active" })
    .select("eventId")
    .lean<IEventStaff[]>();
  return staff.map((row) => row.eventId);
}

export async function getAccessibleEvents(
  userId: string,
): Promise<{ events: IEvent[]; roles: Map<string, EventRole> }> {
  await dbConnect();
  const staff = await EventStaff.find({ userId, status: "active" })
    .select("eventId role")
    .lean<IEventStaff[]>();

  const roles = new Map<string, EventRole>();
  for (const row of staff) roles.set(row.eventId.toString(), row.role);

  const eventIds = staff.map((row) => row.eventId);
  const events = await Event.find({
    $or: [{ ownerId: userId }, { _id: { $in: eventIds } }],
  })
    .sort({ createdAt: -1 })
    .lean<IEvent[]>();

  for (const event of events) {
    if (event.ownerId.toString() === userId) roles.set(event._id.toString(), "owner");
    else if (!roles.has(event._id.toString())) {
      const row = staff.find(
        (s) => s.eventId.toString() === event._id.toString(),
      );
      if (row) roles.set(event._id.toString(), row.role);
    }
  }

  return { events, roles };
}

export function canManageGuests(role: EventRole | null): boolean {
  return role === "owner" || role === "manager";
}

export function canAdmin(role: EventRole | null): boolean {
  return role === "owner";
}
