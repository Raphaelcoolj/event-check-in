import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvent } from "@/lib/access";
import { PageHeader } from "@/components/page-header";
import { EventForm } from "@/components/events/event-form";
import { EventDangerZone } from "@/components/events/event-danger-zone";
import { Button } from "@/components/ui/button";
import { StatsGridHint } from "@/components/events/stats-grid-hint";

function iso(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

export default async function EventSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access || access.role !== "owner") notFound();
  const { event } = access;

  const initial = {
    id: event._id.toString(),
    name: event.name,
    description: event.description,
    category: event.category,
    coverImageUrl: event.coverImage?.secureUrl ?? "",
    coverImagePublicId: event.coverImage?.publicId ?? "",
    logoUrl: event.logo?.secureUrl ?? "",
    logoPublicId: event.logo?.publicId ?? "",
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    timezone: event.timezone,
    venueName: event.venue.name,
    venueAddress: event.venue.address,
    venueInstructions: event.venue.instructions ?? "",
    maxGuests: event.capacity.maxGuests,
    maxPlusOnes: event.capacity.maxPlusOnes,
    registrationAllocation: event.capacity.registrationAllocation,
    invitationAllocation: event.capacity.invitationAllocation,
    visibility: event.visibility,
    status: event.status,
    registrationSettings: {
      publicEnabled: event.registrationSettings.publicEnabled,
      privateEnabled: event.registrationSettings.privateEnabled,
      approvalMode: event.registrationSettings.approvalMode,
      deadline: iso(event.registrationSettings.deadline),
      waitlistEnabled: event.registrationSettings.waitlistEnabled,
      maxRegistrations: event.registrationSettings.maxRegistrations,
      plusOnesAllowed: event.registrationSettings.plusOnesAllowed,
      customFormFields: event.registrationSettings.customFormFields,
    },
    checkInSettings: {
      enabled: event.checkInSettings.enabled,
      opensAt: iso(event.checkInSettings.opensAt),
      closesAt: iso(event.checkInSettings.closesAt),
    },
    branding: {
      accentColor: event.branding.accentColor,
      tagline: event.branding.tagline ?? "",
    },
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Event settings"
        description="Update the event identity, schedule, capacity and access rules."
        actions={
          <Button asChild variant="outline">
            <Link href={`/e/${event.slug}`} target="_blank">
              View public page <ExternalLink />
            </Link>
          </Button>
        }
      />

      <StatsGridHint
        title="Changes affect future invitations and check-ins"
        description="Existing guest credentials remain valid unless you revoke them. Allocation changes cannot remove responses already recorded against a campaign."
      />

      <EventForm mode="edit" initial={initial} />

      <section className="space-y-4 pt-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-lg font-semibold tracking-tight">Danger zone</h2>
        </div>
        <EventDangerZone
          eventId={id}
          eventName={event.name}
          archived={Boolean(event.archivedAt)}
        />
      </section>
    </div>
  );
}
