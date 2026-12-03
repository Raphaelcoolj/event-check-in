import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvents } from "@/lib/access";
import { createEvent } from "@/lib/services/events";
import { eventInputSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { Event } from "@/models/Event";

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;

    const url = new URL(request.url);
    const search = (url.searchParams.get("search") ?? "").trim();
    const status = url.searchParams.get("status") ?? "";

    const { events, roles } = await getAccessibleEvents(auth.user.id);
    const filtered = events.filter((event) => {
      if (status && event.status !== status) return false;
      if (search) {
        const haystack = `${event.name} ${event.venue.name} ${event.category}`.toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      return true;
    });

    return jsonOk({
      events: filtered.map((event) => ({
        id: event._id.toString(),
        name: event.name,
        slug: event.slug,
        date: event.date,
        startTime: event.startTime,
        status: event.status,
        category: event.category,
        venue: event.venue.name,
        counter: event.counters,
        coverImage: event.coverImage,
        role: roles.get(event._id.toString()) ?? "owner",
      })),
    });
  } catch (error) {
    console.error("[events:list]", error);
    return jsonError("Could not load events.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "event-create", 30, 60 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;

    const parsed = await readJson(request, eventInputSchema);
    if (parsed.response) return parsed.response;

    if (parsed.data.registrationSettings.deadline) {
      const deadline = new Date(parsed.data.registrationSettings.deadline);
      const eventDate = new Date(`${parsed.data.date}T23:59:59`);
      if (deadline > eventDate) {
        return jsonError("Registration deadline cannot be after the event.", 422, {
          code: "INVALID_DEADLINE",
        });
      }
    }
    if (parsed.data.checkInSettings.opensAt && parsed.data.checkInSettings.closesAt) {
      if (
        new Date(parsed.data.checkInSettings.opensAt) >=
        new Date(parsed.data.checkInSettings.closesAt)
      ) {
        return jsonError("Check-in must close after it opens.", 422, {
          code: "INVALID_CHECKIN_WINDOW",
        });
      }
    }

    const event = await createEvent(auth.user.id, parsed.data);
    return jsonOk(
      {
        event: {
          id: event._id.toString(),
          name: event.name,
          slug: event.slug,
        },
        redirectTo: `/dashboard/events/${event._id.toString()}`,
      },
      201,
    );
  } catch (error) {
    console.error("[events:create]", error);
    return jsonError("Could not create the event.", 500);
  }
}
