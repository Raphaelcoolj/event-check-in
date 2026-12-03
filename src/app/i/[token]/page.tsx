import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  MapPin,
  Mail,
  ShieldCheck,
  Users,
} from "lucide-react";
import { dbConnect } from "@/lib/db";
import { hashToken } from "@/lib/tokens";
import {
  InvitationCampaign,
  type IInvitationCampaign,
} from "@/models/InvitationCampaign";
import { Event, type IEvent } from "@/models/Event";
import { PublicShell } from "@/components/public/public-shell";
import { PublicRegistrationForm } from "@/components/public/public-registration-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatEventDateLong } from "@/lib/date";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your invitation" };

async function loadInvitation(token: string): Promise<{
  campaign: IInvitationCampaign;
  event: IEvent;
} | null> {
  await dbConnect();
  const campaign = await InvitationCampaign.findOne({
    tokenHash: hashToken(token),
  }).lean<IInvitationCampaign>();
  if (!campaign) return null;
  const event = await Event.findById(campaign.eventId).lean<IEvent>();
  if (!event) return null;
  return { campaign, event };
}

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const loaded = await loadInvitation(token);
  if (!loaded) notFound();
  const { campaign, event } = loaded;

  if (!["published", "private"].includes(event.status)) {
    return (
      <PublicShell width="narrow">
        <Alert variant="warning" title="This event is not currently available">
          The event is not accepting responses right now. Contact the host if you
          believe this is a mistake.
        </Alert>
      </PublicShell>
    );
  }

  const expired = Boolean(
    campaign.expiresAt && new Date(campaign.expiresAt).getTime() <= Date.now(),
  );
  const exhausted =
    campaign.status === "exhausted" ||
    campaign.usedAllocations >= campaign.totalAllocations;
  const revoked = campaign.status === "revoked";
  const privateDisabled = !event.registrationSettings.privateEnabled;
  const deadlinePassed = Boolean(
    event.registrationSettings.deadline &&
      new Date(event.registrationSettings.deadline).getTime() <= Date.now(),
  );

  const unavailable = revoked
    ? {
        title: "This invitation has been revoked",
        message:
          "The host has cancelled this invitation link. Contact them if you need a new one.",
      }
    : expired
      ? {
          title: "This invitation has expired",
          message:
            "The response window for this invitation has closed. Contact the host if you still need to respond.",
        }
      : exhausted
        ? {
            title: "This invitation has reached its limit",
            message:
              "Every allocation on this link has been used. Ask the host for another invitation.",
          }
        : privateDisabled || deadlinePassed
          ? {
              title: "Responses are closed",
              message:
                "The event is not accepting private responses right now. Contact the host for help.",
            }
          : null;

  const plusOnes = Math.min(
    campaign.plusOnesAllowed,
    event.registrationSettings.plusOnesAllowed,
    event.capacity.maxPlusOnes,
  );

  return (
    <PublicShell>
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <div className="relative h-32 bg-gradient-to-br from-[#183B30] via-[#12533F] to-[#0B2A22]">
              {event.coverImage?.secureUrl ? (
                <img
                  src={event.coverImage.secureUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 dot-grid opacity-20" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <Badge className="border-white/20 bg-white/15 text-white backdrop-blur">
                  {campaign.invitationCategory}
                </Badge>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                  {event.name}
                </h1>
              </div>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                You are invited
              </p>
              {campaign.recipient?.name ? (
                <p className="text-lg font-medium">{campaign.recipient.name}</p>
              ) : null}
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  {formatEventDateLong(event.date)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock3 className="h-4 w-4" />
                  {event.startTime}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {event.venue.name}
                </span>
              </div>
              {event.venue.address ? (
                <p className="text-xs text-muted-foreground">{event.venue.address}</p>
              ) : null}
              {campaign.message ? (
                <div className="rounded-lg border border-border bg-background/60 p-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {campaign.message}
                  </p>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <Badge variant="outline" className="normal-case tracking-normal">
                  <Users className="h-3 w-3" />
                  {campaign.kind === "shared" ? "Shared invitation" : "Personal invitation"}
                </Badge>
                {plusOnes > 0 ? (
                  <Badge variant="secondary" className="normal-case tracking-normal">
                    {plusOnes} plus-one{plusOnes === 1 ? "" : "s"}
                  </Badge>
                ) : null}
                {campaign.kind === "individual" ? (
                  <Badge variant="info" className="normal-case tracking-normal">
                    <LockKeyhole className="h-3 w-3" /> One response
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card/60 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground">How entry works</p>
                <p className="mt-1">
                  After you respond, you receive a personal reference and PIN. At the
                  door, scan the event QR and enter those details with your full name.
                </p>
              </div>
            </div>
          </div>

          {campaign.recipient?.email ? (
            <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
              <Mail className="h-3 w-3" />
              Personal to {campaign.recipient.email}
            </p>
          ) : null}
        </div>

        <div>
          {unavailable ? (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <LockKeyhole className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-xl font-semibold tracking-tight">
                {unavailable.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {unavailable.message}
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <Button asChild variant="outline">
                  <Link href="/credentials/recover">Recover credentials</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href={`/e/${event.slug}`}>View event page</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold">Respond to the invitation</p>
              </div>
              <PublicRegistrationForm
                endpoint={`/api/invitations/${token}/respond`}
                eventName={event.name}
                eventDate={event.date}
                plusOnesAllowed={plusOnes}
                approvalMode={event.registrationSettings.approvalMode}
                customFormFields={event.registrationSettings.customFormFields}
                defaultName={campaign.recipient?.name ?? ""}
                defaultEmail={campaign.recipient?.email ?? ""}
              />
            </div>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
