import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Plus,
  QrCode,
  Send,
  TicketCheck,
  Users,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvents } from "@/lib/access";
import { getAccountAnalytics } from "@/lib/services/analytics";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { TrendChart, DistributionChart } from "@/components/charts/charts";
import { EmptyState } from "@/components/ui/empty-state";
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

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const [{ events }, analytics] = await Promise.all([
    getAccessibleEvents(user.id),
    getAccountAnalytics(user.id),
  ]);

  const rsvpData = [
    { name: "Accepted", count: analytics.totals.accepted },
    { name: "Pending", count: analytics.totals.pending },
    { name: "Declined", count: analytics.totals.declined },
  ].filter((row) => row.count > 0);

  const upcoming = events.filter((event) => event.status !== "completed").slice(0, 5);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Workspace"
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="A live view of every event, invitation and arrival across your accessible workspaces."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/guests">
                <Users /> All guests
              </Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/events/new">
                <Plus /> Create event
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active events"
          value={analytics.totals.activeEvents}
          hint={`${analytics.totals.events} total · ${analytics.totals.draftEvents} drafts`}
          icon={CalendarDays}
        />
        <StatCard
          label="Guests"
          value={formatNumber(analytics.totals.guests)}
          hint={`${formatNumber(analytics.totals.pending)} awaiting a response`}
          icon={Users}
          tone="muted"
        />
        <StatCard
          label="Accepted"
          value={formatNumber(analytics.totals.accepted)}
          hint={`${formatNumber(analytics.totals.declined)} declined`}
          icon={TicketCheck}
          tone="success"
        />
        <StatCard
          label="Checked in"
          value={formatNumber(analytics.totals.checkedIn)}
          hint={`${formatPercent(analytics.totals.attendanceRate)} of accepted guests`}
          icon={CheckCircle2}
          tone="warning"
        />
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Your first event starts here"
          description="Create an event, choose how guests can register, then generate the check-in QR when you are ready."
          action={
            <Button asChild>
              <Link href="/dashboard/events/new">
                <Plus /> Create your first event
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">
                    Registration activity
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Guest responses over the last 60 days of activity.
                  </p>
                </div>
                <Badge variant="outline" className="normal-case tracking-normal">
                  <Clock3 className="h-3 w-3" /> Live data
                </Badge>
              </div>
              <div className="mt-4">
                <TrendChart data={analytics.registrationTimeline} label="Registrations" />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
              <div>
                <h2 className="text-base font-semibold tracking-tight">RSVP mix</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Across all accessible events.
                </p>
              </div>
              <div className="mt-3">
                {rsvpData.length ? (
                  <DistributionChart data={rsvpData} nameKey="name" />
                ) : (
                  <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                    Invitations will appear here.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Events</h2>
                <p className="text-sm text-muted-foreground">
                  Your most recent accessible events.
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/events">
                  View all <ChevronRight />
                </Link>
              </Button>
            </div>

            {upcoming.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                All events are complete. Create a new one to keep going.
              </div>
            ) : (
              <TableWrapper className="rounded-none border-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Guests</TableHead>
                      <TableHead className="text-right">Checked in</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upcoming.map((event) => {
                      const row = analytics.eventsBreakdown.find(
                        (item) => item.id === event._id.toString(),
                      );
                      return (
                        <TableRow key={event._id.toString()}>
                          <TableCell>
                            <Link
                              href={`/dashboard/events/${event._id.toString()}`}
                              className="font-medium hover:text-primary"
                            >
                              {event.name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {event.venue.name || "Venue to be confirmed"}
                            </p>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm">
                            {formatEventDate(event.date)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={event.status} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatNumber(row?.guests ?? 0)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatNumber(row?.checkedIn ?? 0)}
                          </TableCell>
                          <TableCell>
                            <Button asChild variant="ghost" size="icon-sm">
                              <Link
                                href={`/dashboard/events/${event._id.toString()}`}
                                aria-label={`Open ${event.name}`}
                              >
                                <ChevronRight />
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableWrapper>
            )}
          </div>
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Send,
            title: "Invite guests",
            copy: "Share a public link or issue a controlled private campaign.",
            href: events[0]
              ? `/dashboard/events/${events[0]._id.toString()}/invitations`
              : "/dashboard/events",
            action: "Manage invitations",
          },
          {
            icon: QrCode,
            title: "Open the door",
            copy: "Generate one event QR, then let guests verify themselves.",
            href: events[0]
              ? `/dashboard/events/${events[0]._id.toString()}/qr`
              : "/dashboard/events",
            action: "Get the QR",
          },
          {
            icon: Users,
            title: "Review guests",
            copy: "Approve pending registrations and regenerate credentials.",
            href: "/dashboard/guests",
            action: "Guest directory",
          },
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <Link
              key={tile.title}
              href={tile.href}
              className="group rounded-xl border border-border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-sm font-semibold tracking-tight">{tile.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {tile.copy}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                {tile.action}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
