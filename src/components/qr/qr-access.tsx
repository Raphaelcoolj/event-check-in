"use client";

import * as React from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { LoadingButton } from "@/components/loading-button";
import { Alert } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/date";

type QrState = {
  active: boolean;
  url?: string;
  qrDataUrl?: string;
  session?: {
    opensAt: string | null;
    closesAt: string | null;
    createdAt: string;
  } | null;
};

export function QrAccess({
  eventId,
  eventName,
  checkInEnabled,
}: {
  eventId: string;
  eventName: string;
  checkInEnabled: boolean;
}) {
  const [state, setState] = React.useState<QrState>({ active: false });
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [revokeOpen, setRevokeOpen] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/events/${eventId}/check-in-session`, {
        cache: "no-store",
      });
      const json = (await response.json()) as QrState & { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Could not load the check-in QR.");
        return;
      }
      setState(json);
      setError(null);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  React.useEffect(() => {
    load();
  }, [load]);

  async function generate(rotate = false) {
    setBusy(rotate ? "rotate" : "generate");
    setError(null);
    try {
      const response = await fetch(`/api/events/${eventId}/check-in-session`, {
        method: "POST",
      });
      const json = (await response.json()) as QrState & { error?: string };
      if (!response.ok) {
        toast.error(json.error ?? "Could not generate the QR.");
        return;
      }
      setState({ ...json, active: true });
      toast.success(
        rotate
          ? "A new QR has been generated. The previous one no longer works."
          : "Check-in QR generated.",
      );
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function revoke() {
    setBusy("revoke");
    try {
      const response = await fetch(`/api/events/${eventId}/check-in-session`, {
        method: "DELETE",
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(json.error ?? "Could not revoke the QR.");
        return;
      }
      setState({ active: false });
      setRevokeOpen(false);
      toast.success("Check-in QR revoked.");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      {!checkInEnabled ? (
        <Alert variant="warning" title="Check-in is disabled">
          The QR can be generated, but guests cannot check in until check-in is
          enabled in event settings.
        </Alert>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-border bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading access point…
        </div>
      ) : state.active && state.qrDataUrl && state.url ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight">
                    {eventName}
                  </h2>
                  <Badge variant="success" className="normal-case tracking-normal">
                    <span className="live-dot" /> Live
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Guests scan this code and verify their own reference and PIN.
                </p>
              </div>
              <div className="flex gap-2 print:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                >
                  <Printer /> Print
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href = state.qrDataUrl!;
                    link.download = `${eventName.replace(/\s+/g, "-").toLowerCase()}-check-in-qr.png`;
                    link.click();
                  }}
                >
                  <Download /> Download
                </Button>
              </div>
            </div>

            <div className="mx-auto mt-8 max-w-[440px]">
              <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#12533F]">
                    Event check-in
                  </p>
                  <p className="mt-1 text-xl font-semibold tracking-tight text-[#14120E]">
                    {eventName}
                  </p>
                  <p className="mt-1 text-xs text-[#6F6A60]">
                    Scan with your phone camera to verify entry
                  </p>
                </div>
                <img
                  src={state.qrDataUrl}
                  alt={`Check-in QR code for ${eventName}`}
                  className="mx-auto mt-5 h-auto w-full max-w-[340px]"
                />
                <p className="mt-4 text-center text-[10px] uppercase tracking-[0.18em] text-[#6F6A60]">
                  Access · Verify · Enter
                </p>
              </div>
            </div>

            <div className="mx-auto mt-6 max-w-[440px] print:hidden">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Check-in URL
              </p>
              <p className="mt-1 break-all rounded-lg border border-border bg-background/60 p-2.5 font-mono text-[11px]">
                {state.url}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton value={state.url} label="Copy URL" />
                <Button asChild variant="outline" size="sm">
                  <a href={state.url} target="_blank" rel="noreferrer">
                    <Smartphone /> Open on this device
                  </a>
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-semibold tracking-tight">Access point</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="flex items-center gap-1.5 font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" /> Active
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Generated</dt>
                  <dd className="text-right text-xs font-medium">
                    {formatDateTime(state.session?.createdAt)}
                  </dd>
                </div>
                {state.session?.opensAt ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Opens</dt>
                    <dd className="text-right text-xs font-medium">
                      {formatDateTime(state.session.opensAt)}
                    </dd>
                  </div>
                ) : null}
                {state.session?.closesAt ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Closes</dt>
                    <dd className="text-right text-xs font-medium">
                      {formatDateTime(state.session.closesAt)}
                    </dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-4 space-y-2">
                <LoadingButton
                  variant="outline"
                  className="w-full"
                  loading={busy === "rotate"}
                  onClick={() => generate(true)}
                >
                  <RefreshCw /> Rotate QR
                </LoadingButton>
                <Button
                  variant="outline"
                  className="w-full text-destructive hover:text-destructive"
                  onClick={() => setRevokeOpen(true)}
                >
                  <ShieldAlert /> Revoke access
                </Button>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                Rotating immediately invalidates the previous QR. Anyone holding a
                printed copy will need the new code.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold tracking-tight">What the QR contains</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Only a random event token. Guest data, references and PINs never sit
                in the QR itself — they are checked against the database after the
                scan.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <QrCode className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">
            No active check-in QR
          </h2>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Generate one code for this event. Display it on a screen or print it for
            the door. Each guest still needs their personal reference and PIN.
          </p>
          <Button
            className="mt-5"
            onClick={() => generate(false)}
            disabled={busy !== null}
          >
            {busy === "generate" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <QrCode />
            )}
            Generate check-in QR
          </Button>
        </div>
      )}

      <Dialog open={revokeOpen} onOpenChange={setRevokeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke this check-in QR?</DialogTitle>
            <DialogDescription>
              The current code stops working immediately. Existing check-in records
              are kept, and you can generate a new code at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeOpen(false)}>
              Cancel
            </Button>
            <LoadingButton
              variant="destructive"
              loading={busy === "revoke"}
              onClick={revoke}
            >
              Revoke QR
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
