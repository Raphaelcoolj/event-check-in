import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  CalendarClock,
  Mail,
  Send,
  Users,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvents } from "@/lib/access";
import { InvitationCampaign } from "@/models/InvitationCampaign";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Invitations" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "exhausted", label: "Exhausted" },
  { value: "expired", label: "Expired" },
  { value: "revoked", label: "Revoked" },
];

export default async function InvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  const { status = "" } = await searchParams;
  const { events } = await getAccessibleEvents(user.id);
  const eventIds = events.map((event) => event._id);
  const eventNames = new Map(
    events.map((event) => [event._id.toString(), event.name]),
  );

  const statusFilter = (
    ["active", "exhausted", "expired", "revoked"] as const
  ).find((value) => value === status);
  const campaigns = eventIds.length
    ? await InvitationCampaign.find({
        eventId: { $in: eventIds },
        ...(statusFilter ? { status: statusFilter } : {}),
      })
        .sort({ createdAt: -1 })
        .limit(200)
        .lean()
    : [];

  const totalAllocations = campaigns.reduce(
    (sum, campaign) => sum + campaign.totalAllocations,
    0,
  );
  const usedAllocations = campaigns.reduce(
    (sum, campaign) => sum + campaign.usedAllocations,
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Distribution"
        title="Invitations"
        description="Every campaign and personal link across your accessible events."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/events">
              Choose an event <ArrowUpRight />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Campaigns
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {campaigns.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Shared / individual
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {campaigns.filter((campaign) => campaign.kind === "shared").length} /{" "}
            {campaigns.filter((campaign) => campaign.kind === "individual").length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Allocations
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatNumber(totalAllocations)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Used
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatNumber(usedAllocations)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((filter) => {
          const href = filter.value
            ? `/dashboard/invitations?status=${filter.value}`
            : "/dashboard/invitations";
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

      {campaigns.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No invitations found"
          description="Open an event to create a shared campaign or an individual guest link."
          action={
            <Button asChild>
              <Link href="/dashboard/events">
                <Mail /> Go to events
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-border bg-card shadow-card">
          <TableWrapper className="rounded-none border-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Used</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign) => {
                  const eventId = campaign.eventId.toString();
                  return (
                    <TableRow key={campaign._id.toString()}>
                      <TableCell>
                        <p className="font-medium">{campaign.campaignName}</p>
                        <p className="text-xs text-muted-foreground">
                          {campaign.invitationCategory}
                          {campaign.recipient?.name
                            ? ` · ${campaign.recipient.name}`
                            : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/dashboard/events/${eventId}/invitations`}
                          className="text-sm hover:text-primary"
                        >
                          {eventNames.get(eventId) ?? "Event"}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={campaign.kind === "shared" ? "default" : "outline"}
                          className="normal-case tracking-normal"
                        >
                          {campaign.kind === "shared" ? (
                            <>
                              <Users className="h-3 w-3" /> Shared
                            </>
                          ) : (
                            "Individual"
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={campaign.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {campaign.usedAllocations}/{campaign.totalAllocations}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {campaign.expiresAt ? (
                          <span className="flex items-center gap-1">
                            <CalendarClock className="h-3 w-3" />
                            {formatDateTime(campaign.expiresAt)}
                          </span>
                        ) : (
                          "No expiry"
                        )}
                      </TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link
                            href={`/dashboard/events/${eventId}/invitations`}
                            aria-label={`Open ${campaign.campaignName}`}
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
