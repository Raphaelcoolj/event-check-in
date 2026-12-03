import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, Search, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvents } from "@/lib/access";
import { Guest } from "@/models/Guest";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Guests" };
export const dynamic = "force-dynamic";

export default async function GuestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const user = await requireUser();
  const { q = "", page: pageParam } = await searchParams;
  const { events } = await getAccessibleEvents(user.id);
  const eventIds = events.map((event) => event._id);
  const eventNames = new Map(
    events.map((event) => [event._id.toString(), event.name]),
  );

  const page = Math.max(1, Number(pageParam) || 1);
  const limit = 25;
  const search = q.trim();
  const filter: Record<string, unknown> = { eventId: { $in: eventIds } };
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { fullName: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
      { guestReference: { $regex: search.toUpperCase() } },
    ];
  }

  const [guests, total] = eventIds.length
    ? await Promise.all([
        Guest.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Guest.countDocuments(filter),
      ])
    : [[], 0];

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directory"
        title="All guests"
        description="A cross-event view of recent registrations. Open an event to manage approvals and credentials."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form action="/dashboard/guests" method="get" className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search name, email or reference"
            className="pl-9"
            aria-label="Search all guests"
          />
        </form>
        <p className="text-sm text-muted-foreground">
          {formatNumber(total)} guest{total === 1 ? "" : "s"} across {events.length}{" "}
          event{events.length === 1 ? "" : "s"}
        </p>
      </div>

      {guests.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search ? "No guests match that search" : "No guests yet"}
          description={
            search
              ? "Try a different name, email or guest reference."
              : "Guest registrations from all your events will appear here."
          }
          action={
            search ? (
              <Button asChild variant="outline">
                <Link href="/dashboard/guests">Clear search</Link>
              </Button>
            ) : (
              <Button asChild>
                <Link href="/dashboard/events">Go to events</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <TableWrapper className="rounded-none border-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guest</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>RSVP</TableHead>
                  <TableHead>Approval</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {guests.map((guest) => {
                  const eventId = guest.eventId.toString();
                  return (
                    <TableRow key={guest._id.toString()}>
                      <TableCell>
                        <p className="font-medium">
                          {guest.fullName}
                          {guest.attendeeType === "plus_one" ? (
                            <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                              plus-one
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {guest.email || guest.phone || "No contact"}
                        </p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          {guest.guestReference}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/dashboard/events/${eventId}/guests`}
                          className="text-sm hover:text-primary"
                        >
                          {eventNames.get(eventId) ?? "Event"}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm">{guest.invitationCategory}</TableCell>
                      <TableCell>
                        <StatusBadge status={guest.rsvpStatus} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={guest.approvalStatus} />
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <StatusBadge status={guest.checkInStatus} />
                          {guest.checkedInAt ? (
                            <p className="text-[10px] text-muted-foreground">
                              {formatDateTime(guest.checkedInAt)}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link
                            href={`/dashboard/events/${eventId}/guests`}
                            aria-label={`Manage ${guest.fullName}`}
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

          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <p className="text-xs text-muted-foreground">
              Page {page} of {pages}
            </p>
            <div className="flex gap-2">
              <Button
                asChild={page > 1}
                variant="outline"
                size="sm"
                disabled={page <= 1}
              >
                {page > 1 ? (
                  <Link
                    href={`/dashboard/guests?${new URLSearchParams({
                      ...(search ? { q: search } : {}),
                      page: String(page - 1),
                    }).toString()}`}
                  >
                    Previous
                  </Link>
                ) : (
                  <span>Previous</span>
                )}
              </Button>
              <Button
                asChild={page < pages}
                variant="outline"
                size="sm"
                disabled={page >= pages}
              >
                {page < pages ? (
                  <Link
                    href={`/dashboard/guests?${new URLSearchParams({
                      ...(search ? { q: search } : {}),
                      page: String(page + 1),
                    }).toString()}`}
                  >
                    Next
                  </Link>
                ) : (
                  <span>Next</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
