"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Ticket,
  UserRound,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadingButton } from "@/components/loading-button";
import { formatEventDateLong } from "@/lib/date";

type EventContext = {
  name: string;
  date: string;
  startTime: string;
  timezone: string;
  venueName: string;
  venueAddress: string;
};

type Context = {
  event: EventContext;
  open: boolean;
  opensAt: string | null;
  closesAt: string | null;
};

type Verified = {
  verificationToken: string;
  guest: {
    fullName: string;
    category: string;
    attendeeType: "primary" | "plus_one";
  };
  event: EventContext;
};

type Confirmed = {
  guestName: string;
  eventName: string;
  category: string;
  checkedInAt: string;
  method: string;
};

export function CheckInFlow({ token }: { token: string }) {
  const [context, setContext] = React.useState<Context | null>(null);
  const [contextError, setContextError] = React.useState<string | null>(null);
  const [verifying, setVerifying] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [verified, setVerified] = React.useState<Verified | null>(null);
  const [confirmed, setConfirmed] = React.useState<Confirmed | null>(null);

  React.useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(`/api/check-in/${token}`, {
          cache: "no-store",
        });
        const json = (await response.json()) as Context & { error?: string };
        if (!active) return;
        if (!response.ok) {
          setContextError(json.error ?? "This check-in link is not valid.");
          return;
        }
        setContext(json);
      } catch {
        if (active) setContextError("Network error. Refresh the page to try again.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setVerifying(true);
    setError(null);
    const data = new FormData(form);
    try {
      const response = await fetch("/api/check-in/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventToken: token,
          guestReference: data.get("guestReference"),
          pin: data.get("pin"),
          fullName: data.get("fullName"),
        }),
      });
      const json = (await response.json()) as Verified & { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Could not verify those details.");
        return;
      }
      setVerified(json);
      form.reset();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function confirm() {
    if (!verified) return;
    setConfirming(true);
    setError(null);
    try {
      const response = await fetch("/api/check-in/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationToken: verified.verificationToken }),
      });
      const json = (await response.json()) as {
        attendance?: Confirmed;
        error?: string;
      };
      if (!response.ok || !json.attendance) {
        setError(json.error ?? "Could not record attendance.");
        return;
      }
      setConfirmed(json.attendance);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setConfirming(false);
    }
  }

  if (contextError) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertCircle className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          Check-in unavailable
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {contextError}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Ask the event host for a fresh QR code, or find the entrance desk for help.
        </p>
      </div>
    );
  }

  if (!context) {
    return (
      <div className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-card">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="overflow-hidden rounded-2xl border border-success/30 bg-card shadow-card">
        <div className="bg-gradient-to-br from-[#12533F] to-[#0B2A22] px-6 py-8 text-center text-white">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur">
            <BadgeCheck className="h-9 w-9" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">You are in</h1>
          <p className="mt-1 text-sm text-white/75">
            Attendance has been recorded. Enjoy {confirmed.eventName}.
          </p>
        </div>
        <div className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-muted/60 p-4">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Guest
              </p>
              <p className="mt-1 text-sm font-semibold">{confirmed.guestName}</p>
            </div>
            <div className="rounded-xl bg-muted/60 p-4">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Checked in
              </p>
              <p className="mt-1 text-sm font-semibold">
                {new Date(confirmed.checkedInAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background/60 p-4">
            <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Keep your credentials handy if you leave and re-enter, though re-entry
              may be controlled by the venue.
            </p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Done</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="success" className="normal-case tracking-normal">
            <ScanLine className="h-3 w-3" /> Event check-in
          </Badge>
          {context.open ? (
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" /> Open
            </span>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground">
              Closed
            </span>
          )}
        </div>
        <h1 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
          {context.event.name}
        </h1>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatEventDateLong(context.event.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" />
            {context.event.startTime}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {context.event.venueName || "Venue"}
          </span>
        </div>
      </div>

      {!context.open ? (
        <Alert variant="warning" title="Check-in is not open">
          {context.opensAt
            ? `Check-in opens ${new Date(context.opensAt).toLocaleString()}.`
            : "Check-in is currently closed for this event."}{" "}
          Please speak to the entrance team if you need help.
        </Alert>
      ) : verified ? (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <p className="text-sm font-semibold">Identity verified</p>
          </div>
          <div className="mt-4 rounded-xl border border-success/25 bg-success/5 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10 text-success">
                <UserRound className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{verified.guest.fullName}</p>
                <p className="text-xs text-muted-foreground">
                  {verified.guest.category}
                  {verified.guest.attendeeType === "plus_one" ? " · Plus-one" : ""}
                </p>
              </div>
            </div>
          </div>
          {error ? <Alert variant="error" className="mt-4">{error}</Alert> : null}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Confirm only if the name above matches the person in front of you. This
            action records attendance once and cannot be undone from this page.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
            <LoadingButton
              size="lg"
              loading={confirming}
              onClick={confirm}
              className="w-full"
            >
              <CheckCircle2 /> Confirm attendance
            </LoadingButton>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                setVerified(null);
                setError(null);
              }}
              disabled={confirming}
            >
              <RotateCcw /> Not me
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={verify}
          className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
          noValidate
        >
          {error ? <Alert variant="error">{error}</Alert> : null}
          <div className="space-y-2">
            <Label htmlFor="checkin-reference">Guest reference</Label>
            <Input
              id="checkin-reference"
              name="guestReference"
              placeholder="ABC-XXXXX"
              autoComplete="off"
              autoCapitalize="characters"
              className="font-mono uppercase"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="checkin-pin">Six-digit PIN</Label>
            <Input
              id="checkin-pin"
              name="pin"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder="••••••"
              className="text-center font-mono text-lg tracking-[0.5em]"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="checkin-name">Full name on the registration</Label>
            <Input
              id="checkin-name"
              name="fullName"
              autoComplete="name"
              placeholder="As it appears on your registration"
              required
            />
            <p className="text-xs text-muted-foreground">
              Accents, spacing and capitalisation are matched leniently.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background/60 p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your reference and PIN are checked against this event only. Five failed
              PIN attempts lock credentials for 15 minutes.
            </p>
          </div>

          <LoadingButton
            type="submit"
            size="lg"
            loading={verifying}
            className="w-full"
          >
            <ShieldCheck /> Verify my details
          </LoadingButton>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Link
              href="/credentials/recover"
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-3 w-3" /> Recover my PIN
            </Link>
            <span className="text-[11px] text-muted-foreground">
              Need help? Ask at the entrance.
            </span>
          </div>
        </form>
      )}
    </div>
  );
}
