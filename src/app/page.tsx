import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarCheck,
  Check,
  CheckCircle2,
  Copy,
  Fingerprint,
  Globe2,
  KeyRound,
  Link2,
  LockKeyhole,
  Mail,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createQrDataUrl } from "@/lib/qr";
import { getAppUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01",
    title: "Create",
    copy: "Set the date, venue, capacity and the form your guests will see.",
    icon: CalendarCheck,
  },
  {
    n: "02",
    title: "Invite",
    copy: "Share a reusable public link or a private campaign with a fixed allocation.",
    icon: Mail,
  },
  {
    n: "03",
    title: "Confirm",
    copy: "Guests register without an account. Accept or decline in one tap.",
    icon: CheckCircle2,
  },
  {
    n: "04",
    title: "Verify",
    copy: "Every attendee gets a personal reference and a hashed six-digit PIN.",
    icon: Fingerprint,
  },
  {
    n: "05",
    title: "Enter",
    copy: "One event QR at the door. Guests self-verify. Attendance updates live.",
    icon: ScanLine,
  },
];

const CAPABILITIES = [
  {
    icon: Link2,
    title: "Invitations that fit the room",
    copy: "One reusable public link, or a private campaign that shares one URL across many invited recipients while enforcing its allocation.",
  },
  {
    icon: KeyRound,
    title: "Credentials, not tickets",
    copy: "Each guest receives a unique reference and PIN. No personal information is ever embedded in a QR code.",
  },
  {
    icon: QrCode,
    title: "A single QR at the door",
    copy: "Display one event code on a screen or poster. Guests scan with their phone and verify their own identity.",
  },
  {
    icon: BarChart3,
    title: "A live command centre",
    copy: "RSVP mix, invitation source, arrivals and no-shows — calculated from your database, not a slide deck.",
  },
  {
    icon: Users,
    title: "Staff with guardrails",
    copy: "Owners, managers and gate staff each get the access they need, scoped to one event.",
  },
  {
    icon: ShieldCheck,
    title: "An audit trail that holds",
    copy: "Check-in attempts, credential changes and assisted entries are recorded with the responsible actor.",
  },
];

const CHECKS = [
  "Event QR credential is active and inside its window",
  "Guest reference belongs to the scanned event",
  "Six-digit PIN matches its salted hash",
  "Submitted name matches the registered guest",
  "RSVP is accepted and registration is approved",
  "Attendance has not already been recorded",
];

const EVENT_TYPES = [
  "Weddings",
  "Corporate",
  "Conferences",
  "Private dinners",
  "University events",
  "Church events",
  "Product launches",
  "Networking",
  "Parties",
  "Institutional gatherings",
];

export default async function LandingPage() {
  const appUrl = getAppUrl();
  let qrDataUrl = "";
  try {
    qrDataUrl = await createQrDataUrl(`${appUrl}/check-in/preview`, { size: 420 });
  } catch {
    qrDataUrl = "";
  }

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main>
        <section className="paper relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 dot-grid opacity-[0.25]" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-6xl gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28">
            <div className="animate-fade-up">
              <Badge variant="outline" className="gap-2 border-primary/20 bg-card/80 normal-case tracking-normal">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Event access management, not just ticketing
              </Badge>
              <h1 className="mt-6 text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[72px]">
                Every guest,
                <br />
                <span className="font-serif italic font-normal tracking-[-0.03em] text-primary">
                  accounted for.
                </span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                Create events, share public or private invitations, collect RSVPs
                and verify entry with a single event QR. No guest accounts. No
                printed tickets. No clipboard at the door.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/register">
                    Create your first event <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="#how-it-works">See how verification works</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {["No guest app", "Works on any smartphone", "Live attendance"].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-success" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-[540px] animate-fade-up [animation-delay:120ms]">
              <div
                className="absolute -inset-8 rounded-[2.5rem] bg-gradient-to-br from-primary/15 via-warning/10 to-transparent blur-2xl"
                aria-hidden="true"
              />
              <div className="relative rotate-[-1.25deg] rounded-2xl border border-border bg-card p-3 shadow-lift sm:p-4">
                <div className="flex items-center gap-2 border-b border-border px-1.5 pb-3">
                  <span className="h-2 w-2 rounded-full bg-destructive/50" />
                  <span className="h-2 w-2 rounded-full bg-warning/60" />
                  <span className="h-2 w-2 rounded-full bg-success/60" />
                  <span className="ml-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Access / Overview
                  </span>
                  <Badge variant="success" className="ml-auto normal-case tracking-normal">
                    <span className="live-dot" /> Live
                  </Badge>
                </div>

                <div className="mt-3 overflow-hidden rounded-xl border border-border">
                  <div className="relative h-28 bg-gradient-to-br from-[#183B30] via-[#12533F] to-[#0B2A22] p-4 text-white">
                    <div className="absolute inset-0 dot-grid opacity-20" />
                    <div className="relative flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] uppercase tracking-[0.16em]">
                          Example event
                        </span>
                        <span className="text-[9px] uppercase tracking-[0.16em] text-white/60">
                          Fri, 12 Sep
                        </span>
                      </div>
                      <div>
                        <p className="text-lg font-semibold tracking-tight">
                          The Executive Evening
                        </p>
                        <p className="text-[11px] text-white/60">
                          The Glasshouse · Victoria Island
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-border bg-card">
                    {[
                      { label: "Accepted", value: "248" },
                      { label: "Checked in", value: "184" },
                      { label: "Arrival", value: "74%" },
                    ].map((stat) => (
                      <div key={stat.label} className="p-3">
                        <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                          {stat.label}
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex h-20 items-end gap-1.5 border-t border-border px-3 pb-2 pt-3">
                    {[24, 38, 32, 52, 46, 61, 55, 72, 68, 84, 78, 92].map(
                      (height, index) => (
                        <span
                          key={index}
                          className="flex-1 rounded-sm bg-primary/100"
                          style={{ height: `${height}%`, opacity: 0.35 + index / 20 }}
                        />
                      ),
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-background/60 p-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-success/10 text-success">
                    <UserCheck className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium">
                      Amara Okafor checked in
                    </p>
                    <p className="text-[9px] text-muted-foreground">
                      VIP · self-service · just now
                    </p>
                  </div>
                  <Badge variant="success" className="ml-auto normal-case tracking-normal">
                    Verified
                  </Badge>
                </div>
              </div>

              <div className="absolute -bottom-10 -left-3 w-40 rotate-[-4deg] rounded-xl border border-border bg-card p-3 shadow-lift sm:-left-8 sm:w-44">
                <div className="flex items-center justify-between">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Event QR
                  </p>
                  <QrCode className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="mt-2 rounded-lg border border-border bg-white p-2">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Preview of a generated event check-in QR code"
                      width={144}
                      height={144}
                      className="h-auto w-full"
                    />
                  ) : (
                    <div className="flex aspect-square items-center justify-center text-[10px] text-muted-foreground">
                      QR preview
                    </div>
                  )}
                </div>
                <p className="mt-2 text-center text-[9px] text-muted-foreground">
                  Scan to verify entry
                </p>
              </div>

              <div className="absolute -right-2 top-10 w-44 rotate-[3deg] rounded-xl border border-border bg-card p-3 shadow-lift sm:-right-6 sm:top-14">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Fingerprint className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold">Guest credential</p>
                    <p className="text-[8px] text-muted-foreground">Personal &amp; hashed</p>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between rounded-md bg-muted/60 px-2 py-1.5">
                    <span className="text-[8px] uppercase tracking-wide text-muted-foreground">
                      Ref
                    </span>
                    <span className="font-mono text-[10px] font-semibold">
                      SOB-8K29X
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-md bg-muted/60 px-2 py-1.5">
                    <span className="text-[8px] uppercase tracking-wide text-muted-foreground">
                      PIN
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.25em]">
                      ••••••
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border bg-card/50">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-5 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground sm:px-6">
            <span className="text-foreground">Built for</span>
            {EVENT_TYPES.slice(0, 7).map((type) => (
              <span key={type}>{type}</span>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-2xl">
            <p className="eyebrow">The access loop</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              Five moves from invitation to entry.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              One system holds the entire journey. Every response consumes exactly
              one allocation, every attendee gets their own credentials, and every
              entry is verified server-side.
            </p>
          </div>

          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.n}
                  className="group relative rounded-xl border border-border bg-card p-5 shadow-card transition-shadow hover:shadow-lift"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {step.n}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="mt-6 text-base font-semibold tracking-tight">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.copy}
                  </p>
                  {index < STEPS.length - 1 ? (
                    <span
                      className="absolute -right-2.5 top-10 hidden h-px w-3 bg-border lg:block"
                      aria-hidden="true"
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>

        <section id="capabilities" className="border-y border-border bg-card/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
              <div>
                <p className="eyebrow">Capabilities</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                  The details that make a door work.
                </h2>
              </div>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground lg:justify-self-end">
                Public links for open registration. Private campaigns for controlled
                lists. Allocation enforcement in the database, not in a spreadsheet.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((capability, index) => {
                const Icon = capability.icon;
                return (
                  <article
                    key={capability.title}
                    className="group rounded-xl border border-border bg-card p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-5 text-base font-semibold tracking-tight">
                      {capability.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {capability.copy}
                    </p>
                    {index === 0 ? (
                      <div className="mt-5 space-y-2">
                        <div className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-xs">
                          <Globe2 className="h-3.5 w-3.5 text-success" />
                          <span className="font-medium">Public link</span>
                          <span className="ml-auto text-muted-foreground">reusable</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-xs">
                          <LockKeyhole className="h-3.5 w-3.5 text-primary" />
                          <span className="font-medium">Private campaign</span>
                          <span className="ml-auto font-mono text-muted-foreground">
                            96 / 100
                          </span>
                        </div>
                      </div>
                    ) : null}
                    {index === 1 ? (
                      <div className="mt-5 flex items-center gap-2 rounded-lg border border-border bg-background/60 p-3">
                        <span className="rounded-md bg-primary px-2 py-1 font-mono text-[10px] text-primary-foreground">
                          SOB-8K29X
                        </span>
                        <span className="font-mono text-[11px] tracking-[0.25em] text-muted-foreground">
                          ••••••
                        </span>
                        <Copy className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="security" className="bg-[#10241E] text-white">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
                Security at the door
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                Verification happens on the server. Every time.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/65">
                The event QR carries only a random token. Guest credentials are
                personal, hashed and checked against the event before entry is
                recorded. Two simultaneous requests can never check in the same
                guest twice.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {["Atomic check-in", "Hashed tokens", "Rate-limited PINs", "Audit log"].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/75"
                    >
                      {chip}
                    </span>
                  ),
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#8FE3B8]" />
                  <p className="text-sm font-medium">Identity check</p>
                </div>
                <Badge className="border-transparent bg-[#8FE3B8]/15 text-[#A9ECCA]">
                  Eligible
                </Badge>
              </div>
              <ul className="mt-5 space-y-3">
                {CHECKS.map((check) => (
                  <li key={check} className="flex items-start gap-3 text-sm text-white/75">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8FE3B8]/15 text-[#A9ECCA]">
                      <Check className="h-3 w-3" />
                    </span>
                    {check}
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-xl border border-white/10 bg-[#0A1A15] p-4">
                <div className="flex items-center gap-2 text-xs text-white/45">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Attendance is recorded only after the guest confirms.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="events" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow">One platform</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                From a private dinner to a hall of 2,000.
              </h2>
            </div>
            <Button asChild variant="outline">
              <Link href="/register">
                Start with your event <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {EVENT_TYPES.map((type) => (
              <div
                key={type}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-sm shadow-card"
              >
                <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate">{type}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-border bg-primary text-primary-foreground">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 py-16 sm:px-6 sm:py-20 lg:flex-row lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-foreground/50">
                Create. Invite. Confirm. Verify. Enter.
              </p>
              <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                Your next event deserves a calmer door.
              </h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90">
                <Link href="/register">
                  Create an account <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
              >
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
