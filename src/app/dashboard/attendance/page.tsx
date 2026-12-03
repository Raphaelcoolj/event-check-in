import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvents } from "@/lib/access";
import { CheckIn } from "@/models/CheckIn";
import { Guest } from "@/models/Guest";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/date";
import { formatNumber, formatPercent } from "@/lib/utils";

export const metadata: Metadata = { title: "Attendance" };
export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const user = await requireUser();
  const { events } = await getAccessibleEvents(user.id);
  const eventIds = events.map((event) => event._id);
  const eventMap = new Map(
    events.map((event) => [
      event._id.toString(),
      { name: event.name, venue: event.venue.name },
    ]),
  );

  const [authorised, checkedIn, recent] = eventIds.length
    ? await Promise.all([
        Guest.countDocuments({
          eventId: { $in: eventIds },
          rsvpStatus: "accepted",
          approvalStatus: "approved",
        }),
        CheckIn.countDocuments({
          eventId: { $in: eventIds },
          status: "recorded",
        }),
        CheckIn.find({ eventId: { $in: eventIds }, status: "recorded" })
          .sort({ checkedInAt: -1 })
          .limit(40)
          .populate("guestId", "fullName invitationCategory guestReference")
          .lean(),
      ])
    : [0, 0, []];

  const rate = authorised > 0 ? (checkedIn / authorised) * 100 : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="The door"
        title="Attendance"
        description="Every recent arrival across the events you can access."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/events">
              Open event boards <ArrowUpRight />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Authorised"
          value={formatNumber(authorised)}
          hint="Accepted and approved"
          icon={ShieldCheck}
        />
        <StatCard
          label="Checked in"
          value={formatNumber(checkedIn)}
          hint="All accessible events"
          icon={UserCheck}
          tone="success"
        />
        <StatCard
          label="Yet to arrive"
          value={formatNumber(Math.max(0, authorised - checkedIn))}
          hint="Still expected"
          icon={Clock3}
          tone="muted"
        />
        <StatCard
          label="Attendance rate"
          value={formatPercent(rate)}
          hint="Checked in vs authorised"
          icon={CheckCircle2}
          tone="warning"
        />
      </div>

      {recent.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No arrivals recorded yet"
          description="Open an event and generate its check-in QR to start recording attendance."
          action={
            <Button asChild>
              <Link href="/dashboard/events">Choose an event</Link>
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold tracking-tight">Recent arrivals</h2>
            <p className="text-sm text-muted-foreground">
              The latest {recent.length} recorded check-ins.
            </p>
          </div>
          <ul className="divide-y divide-border">
            {recent.map((row) => {
              const guest = row.guestId as unknown as {
                _id: string;
                fullName: string;
                invitationCategory: string;
                guestReference: string;
              } | null;
              const eventId = row.eventId.toString();
              const event = eventMap.get(eventId);
              return (
                <li
                  key={row._id.toString()}
                  className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {guest?.fullName ?? "Guest"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {guest?.invitationCategory ?? "General"} ·{" "}
                      <span className="font-mono">{guest?.guestReference ?? "—"}</span>
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {event?.name ?? "Event"}
                    </p>
                  </div>
                  <Badge
                    variant={row.checkInMethod === "staff_assisted" ? "info" : "success"}
                    className="normal-case tracking-normal"
                  >
                    {row.checkInMethod === "staff_assisted"
                      ? "Staff assisted"
                      : "Self-service"}
                  </Badge>
                  <div className="w-full text-right text-[11px] text-muted-foreground sm:w-auto">
                    {formatDateTime(row.checkedInAt)}
                  </div>
                  <Button asChild variant="ghost" size="icon-sm">
                    <Link
                      href={`/dashboard/events/${eventId}/attendance`}
                      aria-label="Open event attendance"
                    >
                      <ArrowUpRight />
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
