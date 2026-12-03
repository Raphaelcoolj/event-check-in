import Link from "next/link";
import type { Metadata } from "next";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Percent,
  Users,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccountAnalytics } from "@/lib/services/analytics";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { TrendChart, DistributionChart } from "@/components/charts/charts";
import { StatusBadge } from "@/components/status-badge";
import { formatEventDate } from "@/lib/date";
import { formatNumber, formatPercent } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireUser();
  const analytics = await getAccountAnalytics(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Signals"
        title="Workspace analytics"
        description="How your accessible events are responding across invitations, RSVPs and arrivals."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Events"
          value={analytics.totals.events}
          hint={`${analytics.totals.activeEvents} active · ${analytics.totals.draftEvents} drafts`}
          icon={CalendarDays}
        />
        <StatCard
          label="Guests"
          value={formatNumber(analytics.totals.guests)}
          hint={`${formatNumber(analytics.totals.invitations)} invitation allocations`}
          icon={Users}
          tone="muted"
        />
        <StatCard
          label="Accepted"
          value={formatNumber(analytics.totals.accepted)}
          hint={`${formatNumber(analytics.totals.declined)} declined · ${formatNumber(analytics.totals.pending)} pending`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Attendance"
          value={formatPercent(analytics.totals.attendanceRate)}
          hint={`${formatNumber(analytics.totals.checkedIn)} checked in`}
          icon={Percent}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold tracking-tight">
              Registration activity
            </h2>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            New guests across all accessible events.
          </p>
          <div className="mt-4">
            <TrendChart data={analytics.registrationTimeline} label="Registrations" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold tracking-tight">Check-in activity</h2>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Arrivals recorded at the door.
          </p>
          <div className="mt-4">
            <TrendChart data={analytics.checkInTimeline} label="Check-ins" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold tracking-tight">RSVP mix</h2>
          <div className="mt-3">
            <DistributionChart
              data={[
                { name: "Accepted", count: analytics.totals.accepted },
                { name: "Pending", count: analytics.totals.pending },
                { name: "Declined", count: analytics.totals.declined },
              ].filter((row) => row.count > 0)}
              nameKey="name"
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold tracking-tight">Event breakdown</h2>
            <p className="text-sm text-muted-foreground">
              Guest and arrival counts for your latest events.
            </p>
          </div>
          <TableWrapper className="rounded-none border-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Guests</TableHead>
                  <TableHead className="text-right">Checked in</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.eventsBreakdown.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/events/${event.id}/analytics`}
                        className="font-medium hover:text-primary"
                      >
                        {event.name}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatEventDate(event.date)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={event.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(event.guests)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(event.checkedIn)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableWrapper>
        </div>
      </div>
    </div>
  );
}
