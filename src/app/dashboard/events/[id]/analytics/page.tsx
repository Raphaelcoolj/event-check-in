import { notFound } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  Clock3,
  Percent,
  Send,
  Users,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvent } from "@/lib/access";
import { getEventAnalytics } from "@/lib/services/analytics";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { TrendChart, DistributionChart, BarsChart } from "@/components/charts/charts";
import { formatNumber, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EventAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access) notFound();
  const analytics = await getEventAnalytics(id);
  const { event } = access;

  const rsvp = analytics.rsvpDistribution.map((row) => ({
    name: row.status.replace(/_/g, " "),
    count: row.count,
  }));
  const approval = analytics.approvalDistribution.map((row) => ({
    name: row.status.replace(/_/g, " "),
    count: row.count,
  }));
  const source = analytics.sourceBreakdown.map((row) => ({
    name:
      row.source === "private_shared"
        ? "Private shared"
        : row.source === "individual"
          ? "Individual"
          : "Public",
    count: row.count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Signals"
        title="Analytics"
        description={`Response, invitation and arrival patterns for ${event.name}.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Guests"
          value={formatNumber(analytics.totals.guests)}
          hint={`${formatNumber(analytics.totals.primaryGuests)} primary · ${formatNumber(analytics.totals.plusOnes)} plus-ones`}
          icon={Users}
        />
        <StatCard
          label="Accepted"
          value={formatNumber(analytics.totals.accepted)}
          hint={`${formatNumber(analytics.totals.declinedOrRevoked)} declined or revoked`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Attendance"
          value={formatPercent(analytics.totals.attendanceRate)}
          hint={`${formatNumber(analytics.totals.checkedIn)} of ${formatNumber(analytics.totals.authorised)} authorised`}
          icon={Percent}
          tone="warning"
        />
        <StatCard
          label="No-show rate"
          value={formatPercent(analytics.totals.noShowRate)}
          hint={`${formatNumber(analytics.totals.yetToArrive)} still expected`}
          icon={Clock3}
          tone="muted"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">Registration curve</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Guest records created over time.
          </p>
          <div className="mt-4">
            <TrendChart data={analytics.registrationTimeline} label="Registrations" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">Arrivals</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Check-ins recorded at the door.
          </p>
          <div className="mt-4">
            <TrendChart data={analytics.checkIns.timeline} label="Check-ins" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">RSVP distribution</h2>
          <div className="mt-3">
            <DistributionChart data={rsvp} nameKey="name" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">Approval state</h2>
          <div className="mt-3">
            <DistributionChart data={approval} nameKey="name" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">Guest sources</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Where registrations originate.
          </p>
          <div className="mt-3">
            <BarsChart data={source} nameKey="name" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold tracking-tight">Invitations</h2>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Allocations</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.invitations.campaignAllocations}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Used</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.invitations.campaignUsed}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Remaining</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.invitations.campaignRemaining}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Shared campaigns</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.invitations.sharedCampaigns}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Individual links</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.invitations.individualInvitations}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold tracking-tight">Check-in methods</h2>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Self-service</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.checkIns.selfService}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Staff assisted</dt>
                <dd className="font-medium tabular-nums">
                  {analytics.checkIns.staffAssisted}
                </dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <dt className="text-muted-foreground">Total recorded</dt>
                <dd className="font-semibold tabular-nums">
                  {analytics.checkIns.total}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {analytics.categoryDistribution.length > 0 ? (
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">
            Category distribution
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Guest mix by invitation category.
          </p>
          <div className="mt-3">
            <BarsChart
              data={analytics.categoryDistribution.map((row) => ({
                name: row.category,
                count: row.count,
              }))}
              nameKey="name"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
