import {
  assertSameOrigin,
  enforceRateLimit,
  jsonError,
  jsonOk,
  readJson,
  requireApiUser,
} from "@/lib/api";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import { createManualGuest, RegistrationError } from "@/lib/services/registration";
import { manualGuestSchema } from "@/lib/validation";
import { dbConnect } from "@/lib/db";
import { Guest } from "@/models/Guest";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { getClientIp } from "@/lib/api";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access) return jsonError("Event not found.", 404);

    await dbConnect();
    const url = new URL(request.url);
    const search = (url.searchParams.get("search") ?? "").trim();
    const rsvp = url.searchParams.get("rsvp") ?? "";
    const approval = url.searchParams.get("approval") ?? "";
    const checkin = url.searchParams.get("checkin") ?? "";
    const source = url.searchParams.get("source") ?? "";
    const campaignId = url.searchParams.get("campaignId") ?? "";
    const sort = url.searchParams.get("sort") ?? "newest";
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") ?? 25) || 25),
    );

    const filter: Record<string, unknown> = { eventId: id };
    if (search) {
      filter.$or = [
        { fullName: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        { email: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        { guestReference: { $regex: search.toUpperCase() } },
      ];
    }
    if (rsvp) filter.rsvpStatus = rsvp;
    if (approval) filter.approvalStatus = approval;
    if (checkin) filter.checkInStatus = checkin;
    if (source) filter.invitationType = source;
    if (campaignId) filter.campaignId = campaignId;

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      name: { fullName: 1 },
      status: { rsvpStatus: 1, createdAt: -1 },
    };

    const [guests, total, campaigns] = await Promise.all([
      Guest.find(filter)
        .sort(sortMap[sort] ?? sortMap.newest)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Guest.countDocuments(filter),
      InvitationCampaign.find({ eventId: id }).select("campaignName kind").lean(),
    ]);

    const campaignNames = new Map(
      campaigns.map((campaign) => [
        campaign._id.toString(),
        { name: campaign.campaignName, kind: campaign.kind },
      ]),
    );

    return jsonOk({
      guests: guests.map((guest) => ({
        id: guest._id.toString(),
        fullName: guest.fullName,
        email: guest.email,
        phone: guest.phone,
        guestReference: guest.guestReference,
        invitationType: guest.invitationType,
        invitationCategory: guest.invitationCategory,
        campaignId: guest.campaignId?.toString() ?? null,
        campaignName: guest.campaignId
          ? (campaignNames.get(guest.campaignId.toString())?.name ?? null)
          : null,
        rsvpStatus: guest.rsvpStatus,
        approvalStatus: guest.approvalStatus,
        credentialStatus: guest.credentialStatus,
        checkInStatus: guest.checkInStatus,
        checkedInAt: guest.checkedInAt,
        attendeeType: guest.attendeeType,
        createdAt: guest.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
      campaigns,
    });
  } catch (error) {
    console.error("[guests:list]", error);
    return jsonError("Could not load guests.", 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const limited = enforceRateLimit(request, "manual-guest", 60, 60 * 60 * 1000);
    if (limited) return limited;

    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;
    const { id } = await params;

    const access = await getAccessibleEvent(id, auth.user.id);
    if (!access || !canManageGuests(access.role)) {
      return jsonError("Event not found or you do not have permission.", 404);
    }

    const parsed = await readJson(request, manualGuestSchema);
    if (parsed.response) return parsed.response;

    const result = await createManualGuest(access.event, parsed.data, {
      actorId: auth.user.id,
      ip: getClientIp(request),
    });

    return jsonOk(
      {
        primary: {
          id: result.primary._id.toString(),
          fullName: result.primary.fullName,
          guestReference: result.primary.guestReference,
        },
        attendees: result.attendees.map((guest) => ({
          id: guest._id.toString(),
          fullName: guest.fullName,
          guestReference: guest.guestReference,
        })),
        pins: result.pins,
      },
      201,
    );
  } catch (error) {
    if (error instanceof RegistrationError) {
      return jsonError(error.message, error.status, {
        code: error.code,
        details: error.details,
      });
    }
    console.error("[guests:manual]", error);
    return jsonError("Could not create the guest.", 500);
  }
}
