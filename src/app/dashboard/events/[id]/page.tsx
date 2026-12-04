import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  MapPin,
  Send,
  TicketCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canManageGuests, getAccessibleEvent } from "@/lib/access";
import { getEventAnalytics } from "@/lib/services/analytics";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { TrendChart, DistributionChart } from "@/components/charts/charts";
import { formatEventDateLong } from "@/lib/date";
import { formatNumber, formatPercent } from "@/lib/utils";
import { getAppUrl } from "@/lib/env";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { campaignUrlFromRecord } from "@/lib/services/campaigns";

export const dynamic = "force-dynamic";

export default async function EventOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access) notFound();
  const analytics = await getEventAnalytics(id);
  const { event, role } = access;
  const publicUrl = `${getAppUrl()}/e/${event.slug}`;
  const canShare = canManageGuests(role);
  const campaignLinks = canShare
    ? (
        await InvitationCampaign.find({ eventId: id, status: "active" })
          .select("+tokenEncrypted campaignName kind")
          .sort({ createdAt: -1 })
          .limit(3)
          .lean()
      )
        .map((campaign) => ({
          id: campaign._id.toString(),
          name: campaign.campaignName,
          kind: campaign.kind,
          url: campaignUrlFromRecord(campaign),
        }))
        .filter((campaign) => Boolean(campaign.url))
    : [];

  const rsvpData = [
    { name: "Accepted", count: analytics.totals.accepted },
    { name: "Pending", count: analytics.totals.pending },
    { name: "Declined", count: analytics.totals.declined },
  ].filter((row) => row.count > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total guests"
          value={formatNumber(analytics.totals.guests)}
          hint={`${formatNumber(analytics.totals.primaryGuests)} primary · ${formatNumber(analytics.totals.plusOnes)} plus-ones`}
          icon={Users}
        />
        <StatCard
          label="Accepted"
          value={formatNumber(analytics.totals.accepted)}
          hint={`${formatNumber(analytics.totals.pending)} pending decisions`}
          icon={TicketCheck}
          tone="success"
        />
        <StatCard
          label="Checked in"
          value={formatNumber(analytics.totals.checkedIn)}
          hint={`${formatPercent(analytics.totals.attendanceRate)} of authorised guests`}
          icon={UserCheck}
          tone="warning"
        />
        <StatCard
          label="Yet to arrive"
          value={formatNumber(analytics.totals.yetToArrive)}
          hint="Authorised and not yet recorded"
          icon={Clock3}
          tone="muted"
        />
      </div>

      {canShare ? (
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Guest links</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Copy a link below and send it directly to your guests.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/dashboard/events/${id}/invitations`}>
                <Send /> Manage invitations
              </Link>
            </Button>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-background/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">Public invitation</p>
                  <p className="text-xs text-muted-foreground">
                    One reusable link for open registration.
                  </p>
                </div>
                <Badge
                  variant={
                    event.registrationSettings.publicEnabled ? "success" : "secondary"
                  }
                >
                  {event.registrationSettings.publicEnabled ? "Open" : "Closed"}
                </Badge>
              </div>
              <p className="mt-3 break-all rounded-md bg-muted/50 px-2.5 py-2 font-mono text-[11px] leading-relaxed">
                {publicUrl}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton value={publicUrl} label="Copy link" />
                <Button asChild variant="outline" size="sm">
                  <Link href={`/e/${event.slug}`} target="_blank">
                    Preview <ArrowRight />
                  </Link>
                </Button>
              </div>
              {!event.registrationSettings.publicEnabled ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Enable public registration in event settings to accept responses
                  from this link.
                </p>
              ) : null}
            </div>

            <div className="rounded-lg border border-border bg-background/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">Private invitation links</p>
                  <p className="text-xs text-muted-foreground">
                    Personal or shared links for invited guests.
                  </p>
                </div>
                <Badge variant="outline">{campaignLinks.length}</Badge>
              </div>
              <div className="mt-3 space-y-2">
                {campaignLinks.length ? (
                  campaignLinks.map((campaign) => (
                    <div
                      key={campaign.id}
                      className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">{campaign.name}</p>
                        <p className="truncate font-mono text-[10px] text-muted-foreground">
                          {campaign.url}
                        </p>
                      </div>
                      <CopyButton value={campaign.url!} label="Copy" />
                    </div>
                  ))
                ) : (
                  <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                    No active private links yet. Create one to invite specific
                    guests.
                  </p>
                )}
              </div>
              <Button asChild size="sm" className="mt-3 w-full">
                <Link href={`/dashboard/events/${id}/invitations`}>
                  <Send /> Create private invitation
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Registration curve
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                New guest records created over time.
              </p>
            </div>
            <Badge variant="outline" className="normal-case tracking-normal">
              {analytics.totals.publicRegistrations} public
            </Badge>
          </div>
          <div className="mt-4">
            <TrendChart data={analytics.registrationTimeline} label="Registrations" />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">RSVP mix</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Where the guest list currently sits.
          </p>
          <div className="mt-3">
            {rsvpData.length ? (
              <DistributionChart data={rsvpData} nameKey="name" />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                No responses yet.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold tracking-tight">Event details</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/dashboard/events/${id}/settings`}>
                Manage
              </Link>
            </Button>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Date
              </dt>
              <dd className="mt-0.5 font-medium">{formatEventDateLong(event.date)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Time
              </dt>
              <dd className="mt-0.5 font-medium">
                {event.startTime} – {event.endTime} · {event.timezone}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Venue
              </dt>
              <dd className="mt-0.5 flex items-start gap-1.5 font-medium">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span>
                  {event.venue.name || "To be confirmed"}
                  {event.venue.address ? (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {event.venue.address}
                    </span>
                  ) : null}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Capacity
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums">
                {formatNumber(event.capacity.maxGuests)} guests ·{" "}
                {event.capacity.maxPlusOnes} plus-ones each
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">Invitations</h2>
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-border bg-background/60 p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Campaign allocation</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {analytics.invitations.campaignUsed}/
                  {analytics.invitations.campaignAllocations}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${
                      analytics.invitations.campaignAllocations > 0
                        ? Math.min(
                            100,
                            (analytics.invitations.campaignUsed /
                              analytics.invitations.campaignAllocations) *
                              100,
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {analytics.invitations.campaignRemaining} allocations remaining ·{" "}
                {analytics.invitations.activeCampaigns} active campaigns
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-lg font-semibold tabular-nums">
                  {analytics.invitations.sharedCampaigns}
                </p>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Shared
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2.5">
                <p className="text-lg font-semibold tabular-nums">
                  {analytics.invitations.individualInvitations}
                </p>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Individual
                </p>
              </div>
            </div>

            {role !== "gate_staff" ? (
              <Button asChild variant="outline" className="w-full">
                <Link href={`/dashboard/events/${id}/invitations`}>
                  <Send /> Manage invitations
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

      </div>

      <div className="rounded-xl border border-border bg-card shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Latest arrivals</h2>
            <p className="text-sm text-muted-foreground">
              Recently recorded check-ins for this event.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/dashboard/events/${id}/attendance`}>
              Open board <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="px-5 py-8 sm:px-6">
          {analytics.checkIns.total === 0 ? (
            <div className="flex flex-col items-center gap-2 text-center">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm font-medium">No arrivals recorded yet</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Generate the event QR and let guests verify themselves at the door.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Self-service</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {analytics.checkIns.selfService}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Staff assisted</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {analytics.checkIns.staffAssisted}
                </p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Attendance rate</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {formatPercent(analytics.totals.attendanceRate)}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
