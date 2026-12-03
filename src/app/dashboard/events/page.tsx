import Link from "next/link";
import type { Metadata } from "next";
import {
  CalendarDays,
  ChevronRight,
  MapPin,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvents } from "@/lib/access";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatEventDate } from "@/lib/date";
import { formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Events" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "private", label: "Private" },
  { value: "completed", label: "Completed" },
];

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const user = await requireUser();
  const { status = "", q = "" } = await searchParams;
  const { events, roles } = await getAccessibleEvents(user.id);
  const query = q.trim().toLowerCase();

  const filtered = events.filter((event) => {
    if (status && event.status !== status) return false;
    if (query) {
      const haystack =
        `${event.name} ${event.venue.name} ${event.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Programme"
        title="Events"
        description="Every event you own or help manage, with its invitation and attendance state in one place."
        actions={
          <Button asChild>
            <Link href="/dashboard/events/new">
              <Plus /> Create event
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => {
            const params = new URLSearchParams();
            if (filter.value) params.set("status", filter.value);
            if (q) params.set("q", q);
            const href = params.toString()
              ? `/dashboard/events?${params.toString()}`
              : "/dashboard/events";
            const active = status === filter.value;
            return (
              <Link
                key={filter.value || "all"}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {filter.label}
              </Link>
            );
          })}
        </div>

        <form action="/dashboard/events" method="get" className="relative w-full sm:max-w-xs">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search events or venues"
            className="pl-9"
            aria-label="Search events"
          />
        </form>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={events.length === 0 ? "No events yet" : "No events match this view"}
          description={
            events.length === 0
              ? "Create your first event to start inviting guests and issuing credentials."
              : "Try a different status filter or search term."
          }
          action={
            events.length === 0 ? (
              <Button asChild>
                <Link href="/dashboard/events/new">
                  <Plus /> Create event
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link href="/dashboard/events">Clear filters</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => {
            const id = event._id.toString();
            const role = roles.get(id) ?? "owner";
            const cover = event.coverImage?.secureUrl;
            return (
              <Link
                key={id}
                href={`/dashboard/events/${id}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="relative h-36 overflow-hidden border-b border-border">
                  {cover ? (
                    <img
                      src={cover}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="relative h-full w-full bg-gradient-to-br from-[#183B30] via-[#12533F] to-[#0B2A22]">
                      <div className="absolute inset-0 dot-grid opacity-20" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                    <StatusBadge status={event.status} />
                    {role !== "owner" ? (
                      <Badge variant="outline" className="border-white/30 bg-black/25 text-white backdrop-blur">
                        {role === "manager" ? "Manager" : "Gate staff"}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3">
                    <p className="line-clamp-1 text-base font-semibold text-white">
                      {event.name}
                    </p>
                    <p className="text-xs text-white/75">
                      {event.category} · {formatEventDate(event.date)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    <span className="truncate">
                      {event.venue.name || "Venue to be confirmed"}
                    </span>
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-2.5 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Public
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {formatNumber(event.counters?.publicRegistrations ?? 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Attendees
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {formatNumber(event.counters?.attendees ?? 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Capacity
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {formatNumber(event.capacity.maxGuests)}
                      </p>
                    </div>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                    Open event
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {filtered.length > 0 ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          Showing {filtered.length} of {events.length} accessible events.
        </p>
      ) : null}
    </div>
  );
}
