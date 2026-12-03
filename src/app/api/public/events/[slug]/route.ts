import { jsonError, jsonOk } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { Event } from "@/models/Event";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    await dbConnect();
    const event = await Event.findOne({ slug }).lean();
    if (!event || !["published", "private"].includes(event.status)) {
      return jsonError("Event not found.", 404);
    }
    if (!event.registrationSettings.publicEnabled) {
      return jsonError("Public registration is not available.", 403);
    }

    return jsonOk({
      event: {
        name: event.name,
        slug: event.slug,
        description: event.description,
        category: event.category,
        coverImage: event.coverImage,
        logo: event.logo,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        timezone: event.timezone,
        venue: event.venue,
        branding: event.branding,
        registration: {
          approvalMode: event.registrationSettings.approvalMode,
          deadline: event.registrationSettings.deadline,
          plusOnesAllowed: Math.min(
            event.registrationSettings.plusOnesAllowed,
            event.capacity.maxPlusOnes,
          ),
          customFormFields: event.registrationSettings.customFormFields,
          open:
            (!event.registrationSettings.deadline ||
              new Date(event.registrationSettings.deadline).getTime() > Date.now()) &&
            (event.registrationSettings.maxRegistrations === 0 ||
              event.counters.publicRegistrations <
                event.registrationSettings.maxRegistrations),
        },
      },
    });
  } catch (error) {
    console.error("[public:event]", error);
    return jsonError("Could not load the event.", 500);
  }
}
