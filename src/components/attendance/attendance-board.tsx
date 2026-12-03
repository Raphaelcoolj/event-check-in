"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { LoadingButton } from "@/components/loading-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime, formatTimeAgo } from "@/lib/date";
import { formatNumber, formatPercent } from "@/lib/utils";

type Attendance = {
  authorised: number;
  checkedIn: number;
  yetToArrive: number;
  attendanceRate: number;
  recent: {
    id: string;
    guestName: string;
    category: string;
    guestReference: string;
    method: string;
    checkedInAt: string;
  }[];
  updatedAt: string;
};

type Verification = {
  verificationToken: string;
  guest: {
    fullName: string;
    category: string;
    status: string;
    attendeeType: "primary" | "plus_one";
  };
  event: { name: string; venueName: string };
};

export function AttendanceBoard({
  eventId,
  eventName,
  canManage,
}: {
  eventId: string;
  eventName: string;
  canManage: boolean;
}) {
  const [data, setData] = React.useState<Attendance | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [assistedOpen, setAssistedOpen] = React.useState(false);

  const load = React.useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      try {
        const response = await fetch(`/api/events/${eventId}/attendance`, {
          cache: "no-store",
        });
        const json = (await response.json()) as {
          error?: string;
        } & Partial<Attendance>;
        if (!response.ok) {
          setError(json.error ?? "Could not load attendance.");
          return;
        }
        setData(json as Attendance);
        setError(null);
      } catch {
        if (!quiet) setError("Network error. Please try again.");
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [eventId],
  );

  React.useEffect(() => {
    load();
    const timer = window.setInterval(() => load(true), 10_000);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Authorised"
          value={formatNumber(data?.authorised ?? 0)}
          hint="Accepted and approved"
          icon={ShieldCheck}
        />
        <StatCard
          label="Checked in"
          value={formatNumber(data?.checkedIn ?? 0)}
          hint="Attendance recorded"
          icon={UserCheck}
          tone="success"
        />
        <StatCard
          label="Yet to arrive"
          value={formatNumber(data?.yetToArrive ?? 0)}
          hint="Still expected"
          icon={Clock3}
          tone="muted"
        />
        <StatCard
          label="Attendance rate"
          value={formatPercent(data?.attendanceRate ?? 0)}
          hint={
            data?.updatedAt
              ? `Updated ${formatTimeAgo(data.updatedAt)}`
              : "Waiting for data"
          }
          icon={CheckCircle2}
          tone="warning"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <QrCode className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-medium">Guest self-service</p>
            <p className="text-xs text-muted-foreground">
              Show the event QR and guests verify their own reference and PIN.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/dashboard/events/${eventId}/qr`}>
              <QrCode /> Show QR
            </Link>
          </Button>
          {canManage ? (
            <Button onClick={() => setAssistedOpen(true)}>
              <ScanLine /> Assisted check-in
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="rounded-xl border border-border bg-card shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Recent arrivals</h2>
            <p className="text-sm text-muted-foreground">
              Live from the door · refreshes every 10 seconds.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => load()}
            aria-label="Refresh attendance"
          >
            <RefreshCw className={loading ? "animate-spin" : undefined} />
          </Button>
        </div>

        {!loading && (data?.recent.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Users className="h-6 w-6" />
            </span>
            <p className="text-sm font-medium">No arrivals yet</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              Guests will appear here as soon as attendance is recorded at the door.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {data?.recent.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{row.guestName}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.category} · <span className="font-mono">{row.guestReference}</span>
                  </p>
                </div>
                <Badge
                  variant={row.method === "staff_assisted" ? "info" : "success"}
                  className="normal-case tracking-normal"
                >
                  {row.method === "staff_assisted" ? "Staff assisted" : "Self-service"}
                </Badge>
                <div className="w-full text-right text-[11px] text-muted-foreground sm:w-auto">
                  {formatDateTime(row.checkedInAt)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AssistedCheckInDialog
        open={assistedOpen}
        onOpenChange={setAssistedOpen}
        eventId={eventId}
        eventName={eventName}
        onCheckedIn={() => load(true)}
      />
    </div>
  );
}

function AssistedCheckInDialog({
  open,
  onOpenChange,
  eventId,
  eventName,
  onCheckedIn,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  eventName: string;
  onCheckedIn: () => void;
}) {
  const [step, setStep] = React.useState<"form" | "confirm" | "done">("form");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [verification, setVerification] = React.useState<Verification | null>(null);
  const [checkedInName, setCheckedInName] = React.useState("");

  function reset() {
    setStep("form");
    setLoading(false);
    setError(null);
    setVerification(null);
    setCheckedInName("");
  }

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/check-in/assisted", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          guestReference: data.get("guestReference"),
          pin: data.get("pin"),
          fullName: data.get("fullName"),
        }),
      });
      const json = (await response.json()) as {
        error?: string;
      } & Partial<Verification>;
      if (!response.ok || !json.verificationToken) {
        setError(json.error ?? "Could not verify those details.");
        return;
      }
      setVerification(json as Verification);
      setStep("confirm");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function confirm() {
    if (!verification) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/check-in/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationToken: verification.verificationToken,
        }),
      });
      const json = (await response.json()) as {
        error?: string;
        attendance?: { guestName: string };
      };
      if (!response.ok) {
        setError(json.error ?? "Could not record attendance.");
        return;
      }
      setCheckedInName(json.attendance?.guestName ?? verification.guest.fullName);
      setStep("done");
      onCheckedIn();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {step === "form" ? (
          <>
            <DialogHeader>
              <DialogTitle>Assisted check-in</DialogTitle>
              <DialogDescription>
                Verify a guest&apos;s personal reference, PIN and name for{" "}
                {eventName}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={verify} className="space-y-4">
              {error ? (
                <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="assisted-reference">Guest reference</Label>
                <Input
                  id="assisted-reference"
                  name="guestReference"
                  placeholder="ABC-XXXXX"
                  autoComplete="off"
                  className="font-mono uppercase"
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="assisted-pin">6-digit PIN</Label>
                  <Input
                    id="assisted-pin"
                    name="pin"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    autoComplete="off"
                    className="font-mono tracking-[0.25em]"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assisted-name">Full name</Label>
                  <Input id="assisted-name" name="fullName" autoComplete="off" required />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <LoadingButton type="submit" loading={loading}>
                  <ScanLine /> Verify
                </LoadingButton>
              </DialogFooter>
            </form>
          </>
        ) : null}

        {step === "confirm" && verification ? (
          <>
            <DialogHeader>
              <DialogTitle>Eligible for entry</DialogTitle>
              <DialogDescription>
                Confirm only after you have matched this guest at the door.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl border border-success/25 bg-success/5 p-4">
              <div className="flex items-center gap-2 text-success">
                <ShieldCheck className="h-4 w-4" />
                <p className="text-xs font-semibold uppercase tracking-wide">
                  {verification.guest.status}
                </p>
              </div>
              <p className="mt-3 text-lg font-semibold">
                {verification.guest.fullName}
              </p>
              <p className="text-sm text-muted-foreground">
                {verification.guest.category} ·{" "}
                {verification.guest.attendeeType === "plus_one"
                  ? "Plus-one"
                  : "Primary guest"}
              </p>
            </div>
            {error ? (
              <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button variant="outline" onClick={reset}>
                Verify someone else
              </Button>
              <LoadingButton loading={loading} onClick={confirm}>
                <CheckCircle2 /> Confirm entry
              </LoadingButton>
            </DialogFooter>
          </>
        ) : null}

        {step === "done" ? (
          <>
            <DialogHeader>
              <DialogTitle>Entry recorded</DialogTitle>
              <DialogDescription>
                {checkedInName} is now marked as checked in.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-3 rounded-xl border border-success/25 bg-success/5 py-8">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <p className="text-base font-semibold">{checkedInName}</p>
              <p className="text-xs text-muted-foreground">Attendance confirmed</p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={reset}>
                Check in another guest
              </Button>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
