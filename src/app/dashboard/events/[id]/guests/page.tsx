import { notFound } from "next/navigation";
import { CheckCircle2, Clock3, TicketCheck, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canManageGuests, getAccessibleEvent } from "@/lib/access";
import { getEventAnalytics } from "@/lib/services/analytics";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { GuestsManager } from "@/components/guests/guests-manager";
import { formatNumber, formatPercent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EventGuestsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access || !canManageGuests(access.role)) notFound();
  const analytics = await getEventAnalytics(id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Guest list"
        title="Guests"
        description="Review every registration, approve pending guests and reissue credentials."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Guests"
          value={formatNumber(analytics.totals.guests)}
          hint={`${formatNumber(analytics.totals.primaryGuests)} primary`}
          icon={Users}
        />
        <StatCard
          label="Accepted"
          value={formatNumber(analytics.totals.accepted)}
          hint={`${formatNumber(analytics.totals.pending)} pending`}
          icon={TicketCheck}
          tone="success"
        />
        <StatCard
          label="Checked in"
          value={formatNumber(analytics.totals.checkedIn)}
          hint={`${formatPercent(analytics.totals.attendanceRate)} attendance`}
          icon={CheckCircle2}
          tone="warning"
        />
        <StatCard
          label="Yet to arrive"
          value={formatNumber(analytics.totals.yetToArrive)}
          hint="Authorised guests"
          icon={Clock3}
          tone="muted"
        />
      </div>

      <GuestsManager
        eventId={id}
        plusOnesAllowed={access.event.registrationSettings.plusOnesAllowed}
      />
    </div>
  );
}
