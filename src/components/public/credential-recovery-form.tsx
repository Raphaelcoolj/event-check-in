"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CopyButton } from "@/components/copy-button";
import { LoadingButton } from "@/components/loading-button";
import { formatEventDateLong } from "@/lib/date";

type Recovered = {
  guestName: string;
  guestReference: string;
  pin: string;
  event: {
    name: string;
    date: string;
    startTime: string;
    timezone: string;
    venueName: string;
  };
};

export function CredentialRecoveryForm() {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<Recovered | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/credentials/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          guestReference: data.get("guestReference"),
        }),
      });
      const json = (await response.json()) as Recovered & { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Could not recover your credentials.");
        return;
      }
      setResult(json);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="space-y-4">
        <Alert variant="success" title="New PIN issued">
          The previous PIN no longer works. Your reference stays the same.
        </Alert>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="text-center">
            <p className="text-sm font-medium">{result.guestName}</p>
            <p className="text-xs text-muted-foreground">{result.event.name}</p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-muted/60 p-4">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Guest reference
              </p>
              <p className="mt-1 font-mono text-lg font-semibold">
                {result.guestReference}
              </p>
            </div>
            <div className="rounded-xl bg-muted/60 p-4">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                New PIN
              </p>
              <p className="mt-1 font-mono text-lg font-semibold tracking-[0.2em]">
                {result.pin}
              </p>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-border bg-background/60 p-4">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Event
            </p>
            <p className="mt-1 text-sm font-medium">{result.event.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatEventDateLong(result.event.date)} · {result.event.startTime} ·{" "}
              {result.event.venueName}
            </p>
          </div>
          <CopyButton
            className="mt-4 w-full"
            value={`Guest reference: ${result.guestReference}\nPIN: ${result.pin}`}
            label="Copy credentials"
          />
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/10 p-3 text-xs text-muted-foreground">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            Keep this PIN private. Anyone with your reference and PIN can attempt to
            check in as you, but the name match still has to succeed.
          </div>
          <Button
            variant="outline"
            className="mt-4 w-full"
            onClick={() => setResult(null)}
          >
            <KeyRound /> Recover another credential
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {error ? <Alert variant="error">{error}</Alert> : null}
      <div className="space-y-2">
        <Label htmlFor="recover-email">Email address</Label>
        <Input
          id="recover-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="The email you registered with"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="recover-reference">Guest reference</Label>
        <Input
          id="recover-reference"
          name="guestReference"
          placeholder="ABC-XXXXX"
          autoComplete="off"
          className="font-mono uppercase"
          required
        />
        <p className="text-xs text-muted-foreground">
          Your reference appears in your original confirmation. It looks like{" "}
          <span className="font-mono">ABC-XXXXX</span>.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Recovering issues a new PIN and immediately invalidates the old one. This
            is rate-limited to protect guests.
          </p>
        </div>
      </div>

      <LoadingButton type="submit" size="lg" className="w-full" loading={loading}>
        <CheckCircle2 /> Issue a new PIN
      </LoadingButton>

      <p className="text-center text-xs text-muted-foreground">
        Still awaiting approval?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Contact the organiser
        </Link>{" "}
        and try again once approved.
      </p>
    </form>
  );
}
