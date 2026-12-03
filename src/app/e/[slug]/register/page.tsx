import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  LockKeyhole,
  MapPin,
  Users,
} from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Event, type IEvent } from "@/models/Event";
import { PublicShell } from "@/components/public/public-shell";
import { PublicRegistrationForm } from "@/components/public/public-registration-form";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { formatEventDateLong } from "@/lib/date";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Register" };

async function findEvent(slug: string): Promise<IEvent | null> {
  await dbConnect();
  const event = await Event.findOne({ slug }).lean<IEvent>();
  if (!event || !["published", "private"].includes(event.status)) return null;
  return event;
}

export default async function PublicRegisterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await findEvent(slug);
  if (!event) notFound();

  const deadlinePassed = Boolean(
    event.registrationSettings.deadline &&
      new Date(event.registrationSettings.deadline).getTime() <= Date.now(),
  );
  const open =
    event.registrationSettings.publicEnabled && !deadlinePassed;
  const plusOnes = Math.min(
    event.registrationSettings.plusOnesAllowed,
    event.capacity.maxPlusOnes,
  );

  return (
    <PublicShell width="narrow">
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4 text-muted-foreground">
        <Link href={`/e/${event.slug}`}>
          <ArrowLeft /> Back to event
        </Link>
      </Button>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          Registration
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
          {event.name}
        </h1>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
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
            {event.venue.name || "Venue to be confirmed"}
          </span>
          {plusOnes > 0 ? (
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {plusOnes} plus-one{plusOnes === 1 ? "" : "s"} allowed
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        {open ? (
          <PublicRegistrationForm
            endpoint={`/api/public/events/${event.slug}/register`}
            eventName={event.name}
            eventDate={event.date}
            plusOnesAllowed={plusOnes}
            approvalMode={event.registrationSettings.approvalMode}
            customFormFields={event.registrationSettings.customFormFields}
          />
        ) : (
          <Alert variant="warning" title="Registration is closed">
            {event.registrationSettings.publicEnabled
              ? "The registration deadline for this event has passed."
              : "This event is invitation only. Use the link sent by the host."}
          </Alert>
        )}
      </div>

      <div className="mt-5 rounded-xl border border-border bg-card/60 p-4">
        <div className="flex items-start gap-2.5">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Your name, reference and PIN are used only to verify entry at this event.
            Never share your PIN in public or with another guest.
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
