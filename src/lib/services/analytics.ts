import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { Guest } from "@/models/Guest";
import { CheckIn } from "@/models/CheckIn";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { Event, type IEvent } from "@/models/Event";
import { EventStaff } from "@/models/EventStaff";

type CountRow = { _id: string | null; count: number };

export type TimePoint = { date: string; count: number };

export type EventAnalytics = {
  eventId: string;
  totals: {
    guests: number;
    primaryGuests: number;
    plusOnes: number;
    publicRegistrations: number;
    accepted: number;
    declined: number;
    pending: number;
    revoked: number;
    authorised: number;
    checkedIn: number;
    yetToArrive: number;
    declinedOrRevoked: number;
    attendanceRate: number;
    noShowRate: number;
  };
  invitations: {
    campaignAllocations: number;
    campaignUsed: number;
    campaignRemaining: number;
    sharedCampaigns: number;
    individualInvitations: number;
    activeCampaigns: number;
    exhaustedCampaigns: number;
    revokedCampaigns: number;
    expiredCampaigns: number;
  };
  checkIns: {
    total: number;
    selfService: number;
    staffAssisted: number;
    timeline: TimePoint[];
  };
  rsvpDistribution: { status: string; count: number }[];
  approvalDistribution: { status: string; count: number }[];
  sourceBreakdown: { source: string; count: number }[];
  categoryDistribution: { category: string; count: number }[];
  registrationTimeline: TimePoint[];
};

function toMap(rows: CountRow[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const row of rows) {
    map[row._id ?? "unknown"] = row.count;
  }
  return map;
}

export async function getEventAnalytics(eventId: string): Promise<EventAnalytics> {
  await dbConnect();
  const _id = new Types.ObjectId(eventId);

  const [guestFacets, campaignFacets, checkInFacets, authorisedAgg, event] =
    await Promise.all([
      Guest.aggregate<{
        rsvp: CountRow[];
        approval: CountRow[];
        source: CountRow[];
        category: CountRow[];
        checkin: CountRow[];
        total: { count: number }[];
        primary: { count: number }[];
        plusOnes: { count: number }[];
        timeline: { _id: string; count: number }[];
      }>([
        { $match: { eventId: _id } },
        {
          $facet: {
            rsvp: [{ $group: { _id: "$rsvpStatus", count: { $sum: 1 } } }],
            approval: [
              { $group: { _id: "$approvalStatus", count: { $sum: 1 } } },
            ],
            source: [
              { $group: { _id: "$invitationType", count: { $sum: 1 } } },
            ],
            category: [
              { $group: { _id: "$invitationCategory", count: { $sum: 1 } } },
            ],
            checkin: [
              { $group: { _id: "$checkInStatus", count: { $sum: 1 } } },
            ],
            total: [{ $count: "count" }],
            primary: [
              { $match: { attendeeType: "primary" } },
              { $count: "count" },
            ],
            plusOnes: [
              { $match: { attendeeType: "plus_one" } },
              { $count: "count" },
            ],
            timeline: [
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
              { $limit: 60 },
            ],
          },
        },
      ]),
      InvitationCampaign.aggregate<{
        totals: {
          allocations: number;
          used: number;
          shared: number;
          individual: number;
        }[];
        statuses: CountRow[];
      }>([
        { $match: { eventId: _id } },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  allocations: { $sum: "$totalAllocations" },
                  used: { $sum: "$usedAllocations" },
                  shared: {
                    $sum: { $cond: [{ $eq: ["$kind", "shared"] }, 1, 0] },
                  },
                  individual: {
                    $sum: { $cond: [{ $eq: ["$kind", "individual"] }, 1, 0] },
                  },
                },
              },
            ],
            statuses: [
              { $group: { _id: "$status", count: { $sum: 1 } } },
            ],
          },
        },
      ]),
      CheckIn.aggregate<{
        total: { count: number }[];
        methods: CountRow[];
        timeline: { _id: string; count: number }[];
      }>([
        { $match: { eventId: _id, status: "recorded" } },
        {
          $facet: {
            total: [{ $count: "count" }],
            methods: [
              { $group: { _id: "$checkInMethod", count: { $sum: 1 } } },
            ],
            timeline: [
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$checkedInAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
              { $limit: 60 },
            ],
          },
        },
      ]),
      Guest.aggregate<{ count: number }>([
        {
          $match: {
            eventId: _id,
            rsvpStatus: "accepted",
            approvalStatus: "approved",
          },
        },
        { $count: "count" },
      ]),
      Event.findById(eventId).lean<IEvent>(),
    ]);

  const guests = guestFacets[0] ?? {
    rsvp: [],
    approval: [],
    source: [],
    category: [],
    checkin: [],
    total: [],
    primary: [],
    plusOnes: [],
    timeline: [],
  };
  const campaigns = campaignFacets[0] ?? {
    totals: [],
    statuses: [],
  };
  const checkIns = checkInFacets[0] ?? { total: [], methods: [], timeline: [] };

  const rsvpMap = toMap(guests.rsvp);
  const approvalMap = toMap(guests.approval);
  const sourceMap = toMap(guests.source);
  const categoryMap = toMap(guests.category);
  const statusMap = toMap(campaigns.statuses);
  const methodMap = toMap(checkIns.methods);

  const totalGuests = guests.total[0]?.count ?? 0;
  const primaryGuests = guests.primary[0]?.count ?? 0;
  const plusOnes = guests.plusOnes[0]?.count ?? 0;
  const accepted = rsvpMap.accepted ?? 0;
  const declined = rsvpMap.declined ?? 0;
  const pending = rsvpMap.pending ?? 0;
  const revoked = rsvpMap.revoked ?? 0;
  const authorised = authorisedAgg[0]?.count ?? 0;
  const checkedIn = methodMap
    ? (checkIns.total[0]?.count ?? 0)
    : 0;
  const campaignTotals = campaigns.totals[0] ?? {
    allocations: 0,
    used: 0,
    shared: 0,
    individual: 0,
  };
  const attendanceRate = authorised > 0 ? (checkedIn / authorised) * 100 : 0;
  const noShowRate = authorised > 0 ? ((authorised - checkedIn) / authorised) * 100 : 0;

  return {
    eventId,
    totals: {
      guests: totalGuests,
      primaryGuests,
      plusOnes,
      publicRegistrations: event?.counters?.publicRegistrations ?? 0,
      accepted,
      declined,
      pending,
      revoked,
      authorised,
      checkedIn: Math.min(checkedIn, authorised),
      yetToArrive: Math.max(0, authorised - checkedIn),
      declinedOrRevoked: declined + revoked,
      attendanceRate,
      noShowRate: Math.max(0, noShowRate),
    },
    invitations: {
      campaignAllocations: campaignTotals.allocations,
      campaignUsed: campaignTotals.used,
      campaignRemaining: Math.max(0, campaignTotals.allocations - campaignTotals.used),
      sharedCampaigns: campaignTotals.shared,
      individualInvitations: campaignTotals.individual,
      activeCampaigns: statusMap.active ?? 0,
      exhaustedCampaigns: statusMap.exhausted ?? 0,
      revokedCampaigns: statusMap.revoked ?? 0,
      expiredCampaigns: statusMap.expired ?? 0,
    },
    checkIns: {
      total: checkedIn,
      selfService: methodMap.guest_self_service ?? 0,
      staffAssisted: methodMap.staff_assisted ?? 0,
      timeline: checkIns.timeline.map((row) => ({ date: row._id, count: row.count })),
    },
    rsvpDistribution: guests.rsvp.map((row) => ({
      status: row._id ?? "unknown",
      count: row.count,
    })),
    approvalDistribution: guests.approval.map((row) => ({
      status: row._id ?? "unknown",
      count: row.count,
    })),
    sourceBreakdown: guests.source.map((row) => ({
      source: row._id ?? "unknown",
      count: row.count,
    })),
    categoryDistribution: guests.category.map((row) => ({
      category: row._id ?? "Unknown",
      count: row.count,
    })),
    registrationTimeline: guests.timeline.map((row) => ({
      date: row._id,
      count: row.count,
    })),
  };
}

export type AccountAnalytics = {
  totals: {
    events: number;
    activeEvents: number;
    completedEvents: number;
    draftEvents: number;
    guests: number;
    invitations: number;
    accepted: number;
    declined: number;
    pending: number;
    checkedIn: number;
    attendanceRate: number;
  };
  registrationTimeline: TimePoint[];
  checkInTimeline: TimePoint[];
  eventsBreakdown: {
    id: string;
    name: string;
    date: string;
    status: string;
    guests: number;
    checkedIn: number;
  }[];
};

export async function getAccessibleEventIds(userId: string): Promise<Types.ObjectId[]> {
  await dbConnect();
  const staff = await EventStaff.find({ userId, status: "active" })
    .select("eventId")
    .lean();
  const owned = await Event.find({ ownerId: userId }).select("_id").lean();
  const ids = new Map<string, Types.ObjectId>();
  for (const row of owned) ids.set(row._id.toString(), row._id as Types.ObjectId);
  for (const row of staff) ids.set(row.eventId.toString(), row.eventId as Types.ObjectId);
  return Array.from(ids.values());
}

export async function getAccountAnalytics(userId: string): Promise<AccountAnalytics> {
  await dbConnect();
  const eventIds = await getAccessibleEventIds(userId);
  const events = await Event.find({ _id: { $in: eventIds } })
    .sort({ createdAt: -1 })
    .lean<IEvent[]>();

  if (eventIds.length === 0) {
    return {
      totals: {
        events: 0,
        activeEvents: 0,
        completedEvents: 0,
        draftEvents: 0,
        guests: 0,
        invitations: 0,
        accepted: 0,
        declined: 0,
        pending: 0,
        checkedIn: 0,
        attendanceRate: 0,
      },
      registrationTimeline: [],
      checkInTimeline: [],
      eventsBreakdown: [],
    };
  }

  const [guestAgg, campaignAgg, checkInAgg, perEventGuests, perEventCheckIns] =
    await Promise.all([
      Guest.aggregate<{
        rsvp: CountRow[];
        total: { count: number }[];
        timeline: { _id: string; count: number }[];
      }>([
        { $match: { eventId: { $in: eventIds } } },
        {
          $facet: {
            rsvp: [{ $group: { _id: "$rsvpStatus", count: { $sum: 1 } } }],
            total: [{ $count: "count" }],
            timeline: [
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
              { $limit: 60 },
            ],
          },
        },
      ]),
      InvitationCampaign.aggregate<{ count: number }>([
        { $match: { eventId: { $in: eventIds } } },
        { $group: { _id: null, count: { $sum: "$totalAllocations" } } },
        { $project: { _id: 0, count: 1 } },
      ]),
      CheckIn.aggregate<{
        total: { count: number }[];
        timeline: { _id: string; count: number }[];
      }>([
        { $match: { eventId: { $in: eventIds }, status: "recorded" } },
        {
          $facet: {
            total: [{ $count: "count" }],
            timeline: [
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$checkedInAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
              { $limit: 60 },
            ],
          },
        },
      ]),
      Guest.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { eventId: { $in: eventIds } } },
        { $group: { _id: "$eventId", count: { $sum: 1 } } },
      ]),
      CheckIn.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { eventId: { $in: eventIds }, status: "recorded" } },
        { $group: { _id: "$eventId", count: { $sum: 1 } } },
      ]),
    ]);

  const guests = guestAgg[0] ?? { rsvp: [], total: [], timeline: [] };
  const rsvpMap = toMap(guests.rsvp);
  const guestTotal = guests.total[0]?.count ?? 0;
  const checkedIn = checkInAgg[0]?.total[0]?.count ?? 0;
  const accepted = rsvpMap.accepted ?? 0;
  const invitations =
    (campaignAgg[0]?.count ?? 0) +
    events.reduce((sum, event) => sum + (event.counters?.publicRegistrations ?? 0), 0);

  const guestCounts = new Map(
    perEventGuests.map((row) => [row._id.toString(), row.count]),
  );
  const checkInCounts = new Map(
    perEventCheckIns.map((row) => [row._id.toString(), row.count]),
  );

  return {
    totals: {
      events: events.length,
      activeEvents: events.filter((event) => event.status === "published").length,
      completedEvents: events.filter((event) => event.status === "completed").length,
      draftEvents: events.filter((event) => event.status === "draft").length,
      guests: guestTotal,
      invitations,
      accepted,
      declined: rsvpMap.declined ?? 0,
      pending: rsvpMap.pending ?? 0,
      checkedIn,
      attendanceRate: accepted > 0 ? (checkedIn / accepted) * 100 : 0,
    },
    registrationTimeline: guests.timeline.map((row) => ({
      date: row._id,
      count: row.count,
    })),
    checkInTimeline: (checkInAgg[0]?.timeline ?? []).map((row) => ({
      date: row._id,
      count: row.count,
    })),
    eventsBreakdown: events.slice(0, 8).map((event) => ({
      id: event._id.toString(),
      name: event.name,
      date: event.date,
      status: event.status,
      guests: guestCounts.get(event._id.toString()) ?? 0,
      checkedIn: checkInCounts.get(event._id.toString()) ?? 0,
    })),
  };
}
