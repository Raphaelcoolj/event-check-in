import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvents } from "@/lib/access";
import { EventStaff } from "@/models/EventStaff";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/date";

export const metadata: Metadata = { title: "Team" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const user = await requireUser();
  const { events, roles } = await getAccessibleEvents(user.id);
  const eventIds = events.map((event) => event._id);
  const eventMap = new Map(
    events.map((event) => [event._id.toString(), event.name]),
  );

  const staff = eventIds.length
    ? await EventStaff.find({ eventId: { $in: eventIds } })
        .sort({ createdAt: -1 })
        .limit(200)
        .lean()
    : [];

  const ownedEvents = events.filter(
    (event) => roles.get(event._id.toString()) === "owner",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Team"
        description="Everyone who can help run your events, and the scope they hold."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/events">
              <Users /> Manage per event
            </Link>
          </Button>
        }
      />

      <div className="rounded-xl border border-primary/15 bg-primary/5 p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium">Least privilege, by event</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Managers handle guests and invitations. Gate staff only see attendance
              and check-in. Invite people from each event&apos;s Team tab.
            </p>
            {ownedEvents.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ownedEvents.slice(0, 6).map((event) => (
                  <Button key={event._id.toString()} asChild variant="outline" size="sm">
                    <Link href={`/dashboard/events/${event._id.toString()}/team`}>
                      {event.name}
                    </Link>
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {staff.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No event staff yet"
          description="Open an event you own and use the Team tab to invite managers or gate staff."
          action={
            <Button asChild>
              <Link href="/dashboard/events">Choose an event</Link>
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <TableWrapper className="rounded-none border-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Person</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Invited</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((member) => {
                  const eventId = member.eventId.toString();
                  return (
                    <TableRow key={member._id.toString()}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={member.name || member.email} />
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {member.name || member.email}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/dashboard/events/${eventId}/team`}
                          className="text-sm hover:text-primary"
                        >
                          {eventMap.get(eventId) ?? "Event"}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={member.role} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={member.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(member.invitedAt)}
                      </TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link
                            href={`/dashboard/events/${eventId}/team`}
                            aria-label="Open event team"
                          >
                            <ArrowUpRight />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableWrapper>
        </div>
      )}
    </div>
  );
}
