import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  MapPin,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
} from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Event, type IEvent } from "@/models/Event";
import { PublicShell } from "@/components/public/public-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatEventDateLong } from "@/lib/date";

export const dynamic = "force-dynamic";

async function findEvent(slug: string): Promise<IEvent | null> {
  await dbConnect();
  const event = await Event.findOne({ slug }).lean<IEvent>();
  if (!event || !["published", "private"].includes(event.status)) return null;
  return event;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const event = await findEvent(slug);
    if (!event) return { title: "Event not found" };
    return {
      title: event.name,
      description:
        event.description ||
        `Event details and registration for ${event.name}.`,
    };
  } catch {
    return { title: "Event" };
  }
}

export default async function PublicEventPage({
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
  const publicOpen =
    event.registrationSettings.publicEnabled && !deadlinePassed;
  const plusOnes = Math.min(
    event.registrationSettings.plusOnesAllowed,
    event.capacity.maxPlusOnes,
  );
  const cover = event.coverImage?.secureUrl;
  const logo = event.logo?.secureUrl;

  return (
    <PublicShell>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="relative h-48 bg-gradient-to-br from-[#183B30] via-[#12533F] to-[#0B2A22] sm:h-64">
          {cover ? (
            <img src={cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 dot-grid opacity-20" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <div className="flex items-center gap-2">
              <Badge className="border-white/20 bg-white/15 text-white backdrop-blur">
                {event.category}
              </Badge>
              <Badge className="border-white/20 bg-white/15 text-white backdrop-blur">
                {event.status === "private" ? (
                  <>
                    <LockKeyhole className="h-3 w-3" /> Private
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" /> Published
                  </>
                )}
              </Badge>
            </div>
            <h1 className="mt-2 max-w-2xl text-2xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
              {event.name}
            </h1>
            {event.branding.tagline ? (
              <p className="mt-1 text-sm text-white/75">{event.branding.tagline}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            {logo ? (
              <img
                src={logo}
                alt={`${event.name} logo`}
                className="mb-4 h-12 w-auto max-w-[160px] object-contain"
              />
            ) : null}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-primary" />
                {formatEventDateLong(event.date)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="h-4 w-4 text-primary" />
                {event.startTime} – {event.endTime} · {event.timezone}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" />
                {event.venue.name || "Venue to be confirmed"}
              </span>
            </div>

            {event.description ? (
              <div className="mt-5 whitespace-pre-line text-sm leading-relaxed text-foreground/85">
                {event.description}
              </div>
            ) : null}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">Venue</p>
                </div>
                <p className="mt-2 text-sm">{event.venue.name || "To be confirmed"}</p>
                <p className="text-xs text-muted-foreground">
                  {event.venue.address || "Address to be confirmed"}
                </p>
                {event.venue.instructions ? (
                  <p className="mt-2 border-t border-border pt-2 text-xs leading-relaxed text-muted-foreground">
                    {event.venue.instructions}
                  </p>
                ) : null}
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">At the door</p>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    Scan the event QR at the entrance.
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    Enter your guest reference and six-digit PIN.
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    Your name must match your registration.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-border bg-background/60 p-5">
              {publicOpen ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Ticket className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Registration is open</p>
                      <p className="text-xs text-muted-foreground">
                        No account required
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {event.registrationSettings.approvalMode === "manual"
                      ? "Registrations are reviewed by the organiser. You will receive a reference now and your PIN after approval."
                      : "Respond and receive your personal reference and PIN immediately."}
                  </p>
                  <Button asChild size="lg" className="mt-4 w-full">
                    <Link href={`/e/${event.slug}/register`}>
                      Register to attend <ArrowRight />
                    </Link>
                  </Button>
                  {plusOnes > 0 ? (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      Up to {plusOnes} plus-one{plusOnes === 1 ? "" : "s"} allowed.
                    </p>
                  ) : null}
                </>
              ) : event.registrationSettings.publicEnabled && deadlinePassed ? (
                <>
                  <div className="flex items-center gap-2">
                    <Clock3 className="h-4 w-4 text-warning" />
                    <p className="text-sm font-semibold">Registration closed</p>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    The registration deadline has passed. Contact the organiser if
                    you need help with an existing response.
                  </p>
                  <Button asChild variant="outline" className="mt-4 w-full">
                    <Link href="/credentials/recover">Recover credentials</Link>
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <LockKeyhole className="h-4 w-4 text-primary" />
                    <p className="text-sm font-semibold">Invitation only</p>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    Public registration is not open for this event. Use the personal
                    invitation link sent by the host, or recover existing
                    credentials.
                  </p>
                  <Button asChild variant="outline" className="mt-4 w-full">
                    <Link href="/credentials/recover">Recover credentials</Link>
                  </Button>
                </>
              )}

              <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <p className="flex items-center justify-between">
                  <span>Date</span>
                  <span className="font-medium text-foreground">
                    {formatEventDateLong(event.date)}
                  </span>
                </p>
                <p className="flex items-center justify-between">
                  <span>Starts</span>
                  <span className="font-medium text-foreground">
                    {event.startTime}
                  </span>
                </p>
                <p className="flex items-center justify-between">
                  <span>Timezone</span>
                  <span className="font-medium text-foreground">
                    {event.timezone}
                  </span>
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </PublicShell>
  );
}
