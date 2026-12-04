"use client";

import * as React from "react";
import {
  CalendarClock,
  Link2,
  LockKeyhole,
  MailPlus,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { CopyButton } from "@/components/copy-button";
import { LoadingButton } from "@/components/loading-button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { INVITATION_CATEGORIES } from "@/lib/constants";
import { formatDateTime } from "@/lib/date";
import { formatNumber } from "@/lib/utils";

type Campaign = {
  _id: string;
  campaignName: string;
  kind: "shared" | "individual";
  invitationCategory: string;
  totalAllocations: number;
  usedAllocations: number;
  acceptedCount: number;
  declinedCount: number;
  pendingCount: number;
  plusOnesAllowed: number;
  expiresAt: string | null;
  status: string;
  message: string;
  url?: string | null;
  recipient?: { name?: string; email?: string; phone?: string };
  createdAt: string;
};

type CreatedLink = {
  name: string;
  url: string;
  kind: "shared" | "individual";
};

export function InvitationsManager({
  eventId,
  publicUrl,
  invitationAllocation,
}: {
  eventId: string;
  publicUrl: string;
  invitationAllocation: number;
}) {
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [createdLinks, setCreatedLinks] = React.useState<CreatedLink[]>([]);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<Campaign | null>(null);
  const [revokeTarget, setRevokeTarget] = React.useState<Campaign | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/events/${eventId}/campaigns`);
      const json = (await response.json()) as {
        error?: string;
        campaigns?: Campaign[];
      };
      if (!response.ok) {
        setError(json.error ?? "Could not load invitations.");
        return;
      }
      setCampaigns(json.campaigns ?? []);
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

  const allocationUsed = campaigns.reduce(
    (sum, campaign) => sum + campaign.totalAllocations,
    0,
  );
  const remaining = invitationAllocation > 0
    ? Math.max(0, invitationAllocation - allocationUsed)
    : null;

  async function reissueLink(campaign: Campaign) {
    setBusy(`link:${campaign._id}`);
    try {
      const response = await fetch(`/api/campaigns/${campaign._id}/link`, {
        method: "POST",
      });
      const json = (await response.json()) as { error?: string; url?: string };
      if (!response.ok || !json.url) {
        toast.error(json.error ?? "Could not generate a new link.");
        return;
      }
      setCampaigns((current) =>
        current.map((item) =>
          item._id === campaign._id ? { ...item, url: json.url } : item,
        ),
      );
      setCreatedLinks((current) => [
        { name: campaign.campaignName, url: json.url!, kind: campaign.kind },
        ...current.filter((link) => link.url !== json.url),
      ]);
      toast.success("New guest link generated. The previous link no longer works.");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function revoke() {
    if (!revokeTarget) return;
    setBusy(revokeTarget._id);
    try {
      const response = await fetch(`/api/campaigns/${revokeTarget._id}/revoke`, {
        method: "POST",
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(json.error ?? "Could not revoke the invitation.");
        return;
      }
      toast.success("Invitation link revoked.");
      setRevokeTarget(null);
      load();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Shared campaigns
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {campaigns.filter((campaign) => campaign.kind === "shared").length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Individual links
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {campaigns.filter((campaign) => campaign.kind === "individual").length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Allocations used
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {formatNumber(allocationUsed)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Remaining
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {remaining === null ? "Uncapped" : formatNumber(remaining)}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-sm text-muted-foreground">
          Shared campaigns give one link to many invited guests while consuming the
          allocation once per response. Individual links run for one guest with one
          allocation.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} /> Refresh
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <MailPlus /> New invitation
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Link2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium">Public registration link</p>
              <p className="text-xs text-muted-foreground">
                Always available when public registration is enabled.
              </p>
            </div>
          </div>
          <CopyButton
            value={publicUrl}
            label="Copy public link"
          />
        </div>
      </div>

      {createdLinks.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-success/25 bg-success/5 p-4">
          <p className="text-sm font-medium">New invitation links</p>
          <p className="text-xs text-muted-foreground">
            These links are shown once. Copy and share them now — the token is stored
            only as a hash.
          </p>
          {createdLinks.map((link) => (
            <div
              key={link.url}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{link.name}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {link.url}
                </p>
              </div>
              <CopyButton value={link.url} label="Copy link" />
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setCreatedLinks([])}>
            Dismiss
          </Button>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {!loading && campaigns.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No invitation campaigns yet"
          description="Create a shared campaign for a group or individual links for a controlled guest list."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <MailPlus /> New invitation
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3">
          {campaigns.map((campaign) => {
            const pct =
              campaign.totalAllocations > 0
                ? Math.min(
                    100,
                    (campaign.usedAllocations / campaign.totalAllocations) * 100,
                  )
                : 0;
            return (
              <div
                key={campaign._id}
                className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold">
                        {campaign.campaignName}
                      </h3>
                      <StatusBadge status={campaign.status} />
                      <Badge variant="outline" className="normal-case tracking-normal">
                        {campaign.kind === "shared" ? (
                          <>
                            <Users className="h-3 w-3" /> Shared
                          </>
                        ) : (
                          <>
                            <LockKeyhole className="h-3 w-3" /> Individual
                          </>
                        )}
                      </Badge>
                      <Badge variant="secondary" className="normal-case tracking-normal">
                        {campaign.invitationCategory}
                      </Badge>
                    </div>
                    {campaign.recipient?.name ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {campaign.recipient.name}
                        {campaign.recipient.email
                          ? ` · ${campaign.recipient.email}`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Campaign actions">
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditTarget(campaign)}>
                        Edit allocation
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        destructive
                        onSelect={() => setRevokeTarget(campaign)}
                      >
                        <Trash2 /> Revoke link
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="mt-4 rounded-lg border border-border bg-background/60 p-3">
                  {campaign.url ? (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                          Guest link
                        </p>
                        <p className="mt-1 break-all font-mono text-[11px] leading-relaxed">
                          {campaign.url}
                        </p>
                      </div>
                      <CopyButton value={campaign.url} label="Copy link" />
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-medium">Guest link unavailable</p>
                        <p className="text-xs text-muted-foreground">
                          This campaign was created before links could be recovered.
                          Generate a new link to share it.
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => reissueLink(campaign)}
                        disabled={busy === `link:${campaign._id}` || campaign.status === "revoked"}
                      >
                        <RefreshCw
                          className={
                            busy === `link:${campaign._id}` ? "animate-spin" : undefined
                          }
                        />
                        Generate link
                      </Button>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {campaign.usedAllocations} of {campaign.totalAllocations}{" "}
                        allocations used
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {Math.round(pct)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>{campaign.acceptedCount} accepted</span>
                      <span>{campaign.pendingCount} pending</span>
                      <span>{campaign.declinedCount} declined</span>
                      <span>{campaign.plusOnesAllowed} plus-ones allowed</span>
                      {campaign.expiresAt ? (
                        <span className="flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" />
                          Expires {formatDateTime(campaign.expiresAt)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Created {formatDateTime(campaign.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateCampaignDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        eventId={eventId}
        remaining={remaining}
        onCreated={(link) => {
          setCreateOpen(false);
          setCreatedLinks((current) => [link, ...current]);
          load();
        }}
      />

      <EditCampaignDialog
        campaign={editTarget}
        onClose={() => setEditTarget(null)}
        onSaved={() => {
          setEditTarget(null);
          load();
        }}
      />

      <Dialog open={Boolean(revokeTarget)} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke invitation link?</DialogTitle>
            <DialogDescription>
              New guests will not be able to respond through this link. Guests who
              have already registered keep their credentials unless you revoke them
              individually.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <LoadingButton
              variant="destructive"
              loading={busy === revokeTarget?._id}
              onClick={revoke}
            >
              <Trash2 /> Revoke link
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


function ExpiresAtInput({
  id,
  label,
  value,
  onChange,
  helper,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
}) {
  const initialValue = value ? new Date(value) : null;
  const [date, setDate] = React.useState(
    initialValue && !Number.isNaN(initialValue.getTime())
      ? `${initialValue.getFullYear()}-${String(initialValue.getMonth() + 1).padStart(2, "0")}-${String(initialValue.getDate()).padStart(2, "0")}`
      : "",
  );
  const [hour, setHour] = React.useState(
    initialValue
      ? initialValue.getHours() % 12 || 12
      : 12,
  );
  const [minute, setMinute] = React.useState(
    initialValue ? String(initialValue.getMinutes()).padStart(2, "0") : "00",
  );
  const [period, setPeriod] = React.useState(
    initialValue && initialValue.getHours() >= 12 ? "PM" : "AM",
  );

  React.useEffect(() => {
    if (!value) {
      setDate("");
      return;
    }
    const next = new Date(value);
    if (Number.isNaN(next.getTime())) return;
    setDate(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`,
    );
    setHour(next.getHours() % 12 || 12);
    setMinute(String(next.getMinutes()).padStart(2, "0"));
    setPeriod(next.getHours() >= 12 ? "PM" : "AM");
  }, [value]);

  function compose(
    nextDate: string,
    nextHour: number,
    nextMinute: string,
    nextPeriod: string,
  ) {
    if (!nextDate) return "";
    const [year, month, day] = nextDate.split("-").map(Number);
    const hour24 = (nextHour % 12) + (nextPeriod === "PM" ? 12 : 0);
    const selectedDate = new Date(0);
    selectedDate.setFullYear(year, month - 1, day);
    selectedDate.setHours(hour24, Number(nextMinute), 0, 0);
    return selectedDate.toISOString();
  }

  function updateDate(next: string) {
    setDate(next);
    onChange(compose(next, hour, minute, period));
  }

  function updateTime(
    nextHour = hour,
    nextMinute = minute,
    nextPeriod = period,
  ) {
    onChange(compose(date, nextHour, nextMinute, nextPeriod));
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_5rem_4.5rem]">
        <Input
          id={id}
          type="date"
          value={date}
          onChange={(event) => updateDate(event.target.value)}
          aria-label="Expiration date"
          className="col-span-3 sm:col-span-1"
        />
        <label className="space-y-1">
          <span className="block text-xs text-muted-foreground">Hour</span>
          <select
            value={String(hour).padStart(2, "0")}
            onChange={(event) => {
              const next = Number(event.target.value);
              setHour(next);
              updateTime(next);
            }}
            className="flex h-11 w-full rounded-lg border border-input bg-card px-2 py-2 text-sm shadow-sm transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
              <option key={h} value={String(h).padStart(2, "0")}>
                {h}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-xs text-muted-foreground">Minute</span>
          <select
            value={minute}
            onChange={(event) => {
              const next = event.target.value;
              setMinute(next);
              updateTime(hour, next);
            }}
            className="flex h-11 w-full rounded-lg border border-input bg-card px-2 py-2 text-sm shadow-sm transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => (
              <option key={m} value={String(m).padStart(2, "0")}>
                {String(m).padStart(2, "0")}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-xs text-muted-foreground">AM/PM</span>
          <select
            value={period}
            onChange={(event) => {
              const next = event.target.value;
              setPeriod(next);
              updateTime(hour, minute, next);
            }}
            className="flex h-11 w-full rounded-lg border border-input bg-card px-2 py-2 text-sm shadow-sm transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </label>
      </div>
      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
    </div>
  );
}

function CreateCampaignDialog({
  open,
  onOpenChange,
  eventId,
  remaining,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  remaining: number | null;
  onCreated: (link: CreatedLink) => void;
}) {
  const [kind, setKind] = React.useState<"shared" | "individual">("shared");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [expiresAt, setExpiresAt] = React.useState("");
  const formRef = React.useRef<HTMLFormElement>(null);

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setError(null);
  }

  React.useEffect(() => {
    if (open) {
      setKind("shared");
      setError(null);
      setFieldErrors({});
      setExpiresAt("");
    }
  }, [open]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});
    const data = new FormData(event.currentTarget);
    const campaignName = String(data.get("campaignName") ?? "").trim();
    try {
      const response = await fetch(
        `/api/events/${eventId}/${kind === "individual" ? "invitations" : "campaigns"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            campaignName,
            invitationCategory: data.get("invitationCategory"),
            totalAllocations:
              kind === "individual"
                ? 1
                : Number(data.get("totalAllocations")),
            plusOnesAllowed:
              kind === "individual" ? 0 : Number(data.get("plusOnesAllowed")),
            expiresAt: expiresAt || null,
            message: data.get("message") ?? "",
            recipientName: data.get("recipientName") ?? "",
            recipientEmail: data.get("recipientEmail") ?? "",
            recipientPhone: data.get("recipientPhone") ?? "",
          }),
        },
      );
      const json = (await response.json()) as {
        error?: string;
        details?: { path: string; message: string }[];
        url?: string;
        campaign?: { campaignName: string };
        invitation?: { campaignName: string };
      };
      if (!response.ok) {
        const issues = Array.isArray(json.details) ? json.details : [];
        if (issues.length > 0) {
          setFieldErrors(
            Object.fromEntries(issues.map((issue) => [issue.path, issue.message])),
          );
          setError("Review the highlighted fields and try again.");
          const firstField = formRef.current?.elements.namedItem(issues[0].path);
          if (firstField instanceof HTMLElement) {
            requestAnimationFrame(() => firstField.focus());
          }
        } else {
          setError(json.error ?? "Could not create the invitation.");
        }
        setLoading(false);
        return;
      }
      if (json.url) {
        onCreated({
          name:
            json.campaign?.campaignName ??
            json.invitation?.campaignName ??
            campaignName,
          url: json.url,
          kind,
        });
      }
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1rem)] overflow-y-auto overscroll-contain p-4 sm:w-[calc(100%-2rem)] sm:max-w-xl sm:p-8"
      >
        <DialogHeader>
          <DialogTitle>New invitation</DialogTitle>
          <DialogDescription>
            Choose a shared campaign for a group or a personal link for one guest.
          </DialogDescription>
        </DialogHeader>

        <form ref={formRef} onSubmit={submit} className="space-y-4">
          {error ? (
            <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
            {(
              [
                { value: "shared", label: "Shared campaign", icon: Users },
                { value: "individual", label: "Individual", icon: LockKeyhole },
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const active = kind === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setKind(option.value);
                    setError(null);
                    setFieldErrors({});
                  }}
                  aria-pressed={active}
                  className={
                    active
                      ? "flex items-center justify-center gap-2 rounded-md bg-card px-3 py-2 text-sm font-medium shadow-sm"
                      : "flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
                  }
                >
                  <Icon className="h-4 w-4" /> {option.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="campaignName">
                {kind === "shared" ? "Campaign name" : "Invitation name"}
              </Label>
              <Input
                id="campaignName"
                name="campaignName"
                placeholder={
                  kind === "shared" ? "VIP table · September" : "Alex's invitation"
                }
                required
                minLength={2}
                aria-invalid={Boolean(fieldErrors.campaignName)}
                aria-describedby={
                  fieldErrors.campaignName ? "campaignName-error" : undefined
                }
                onChange={() => clearFieldError("campaignName")}
              />
              {fieldErrors.campaignName ? (
                <p id="campaignName-error" className="text-xs text-destructive">
                  {fieldErrors.campaignName}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="invitationCategory">Category</Label>
              <Select id="invitationCategory" name="invitationCategory" defaultValue="General">
                {INVITATION_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </div>
            {kind === "shared" ? (
              <>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="totalAllocations">Allocations</Label>
                  <div className="mx-auto max-w-xs space-y-2">
                    <Input
                      id="totalAllocations"
                      name="totalAllocations"
                      type="number"
                      min={1}
                      max={remaining ?? 100000}
                      defaultValue={Math.min(50, remaining ?? 50) || 1}
                      required
                      className="text-center text-base font-semibold tabular-nums"
                      aria-invalid={Boolean(fieldErrors.totalAllocations)}
                      aria-describedby={
                        fieldErrors.totalAllocations
                          ? "totalAllocations-error"
                          : "totalAllocations-help"
                      }
                      onChange={() => clearFieldError("totalAllocations")}
                    />
                    <p
                      id={
                        fieldErrors.totalAllocations
                          ? "totalAllocations-error"
                          : "totalAllocations-help"
                      }
                      className={
                        fieldErrors.totalAllocations
                          ? "text-center text-xs text-destructive"
                          : "text-center text-xs text-muted-foreground"
                      }
                    >
                      {fieldErrors.totalAllocations ??
                        (remaining === null
                          ? "Each guest response uses one allocation. No campaign cap is set."
                          : `${remaining} allocation${remaining === 1 ? "" : "s"} remaining.`)}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="plusOnesAllowed">Plus-ones allowed</Label>
                  <Input
                    id="plusOnesAllowed"
                    name="plusOnesAllowed"
                    type="number"
                    min={0}
                    max={20}
                    defaultValue={1}
                    aria-invalid={Boolean(fieldErrors.plusOnesAllowed)}
                    aria-describedby={
                      fieldErrors.plusOnesAllowed
                        ? "plusOnesAllowed-error"
                        : undefined
                    }
                    onChange={() => clearFieldError("plusOnesAllowed")}
                  />
                  {fieldErrors.plusOnesAllowed ? (
                    <p id="plusOnesAllowed-error" className="text-xs text-destructive">
                      {fieldErrors.plusOnesAllowed}
                    </p>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="recipientName">Guest name (optional)</Label>
                  <Input
                    id="recipientName"
                    name="recipientName"
                    autoComplete="name"
                    placeholder="Alex Johnson"
                    aria-invalid={Boolean(fieldErrors.recipientName)}
                    aria-describedby={
                      fieldErrors.recipientName ? "recipientName-error" : undefined
                    }
                    onChange={() => clearFieldError("recipientName")}
                  />
                  {fieldErrors.recipientName ? (
                    <p id="recipientName-error" className="text-xs text-destructive">
                      {fieldErrors.recipientName}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="recipientEmail">Guest email (optional)</Label>
                  <Input
                    id="recipientEmail"
                    name="recipientEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@example.com"
                    aria-invalid={Boolean(fieldErrors.recipientEmail)}
                    aria-describedby={
                      fieldErrors.recipientEmail ? "recipientEmail-error" : undefined
                    }
                    onChange={() => clearFieldError("recipientEmail")}
                  />
                  {fieldErrors.recipientEmail ? (
                    <p id="recipientEmail-error" className="text-xs text-destructive">
                      {fieldErrors.recipientEmail}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="recipientPhone">Guest phone (optional)</Label>
                  <Input
                    id="recipientPhone"
                    name="recipientPhone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+1 555 0100"
                    aria-invalid={Boolean(fieldErrors.recipientPhone)}
                    aria-describedby={
                      fieldErrors.recipientPhone ? "recipientPhone-error" : undefined
                    }
                    onChange={() => clearFieldError("recipientPhone")}
                  />
                  {fieldErrors.recipientPhone ? (
                    <p id="recipientPhone-error" className="text-xs text-destructive">
                      {fieldErrors.recipientPhone}
                    </p>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Add guest details to keep this link organized, or leave them blank
                  and let the guest fill them in when they respond.
                </p>
              </>
            )}
            <div className="space-y-2 sm:col-span-2">
              <ExpiresAtInput
                id="expiresAt"
                label="Expires at (optional)"
                value={expiresAt}
                onChange={setExpiresAt}
                helper="Leave blank for no expiry."
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="message">Invitation message (optional)</Label>
              <Textarea
                id="message"
                name="message"
                rows={3}
                placeholder="A short note from the host."
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={loading}>
              <Plus /> Create invitation
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditCampaignDialog({
  campaign,
  onClose,
  onSaved,
}: {
  campaign: Campaign | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!campaign) return;
    setLoading(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/campaigns/${campaign._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignName: data.get("campaignName"),
          invitationCategory: data.get("invitationCategory"),
          totalAllocations: Number(data.get("totalAllocations")),
          plusOnesAllowed: Number(data.get("plusOnesAllowed")),
          expiresAt: data.get("expiresAt") || null,
          message: data.get("message") ?? "",
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Could not update the invitation.");
        setLoading(false);
        return;
      }
      toast.success("Invitation updated.");
      onSaved();
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={Boolean(campaign)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100vh-4rem)] overflow-y-auto px-4 pb-8 sm:px-6 sm:pb-10 sm:max-w-lg sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>Edit invitation</DialogTitle>
          <DialogDescription>
            Allocation cannot drop below the {campaign?.usedAllocations ?? 0}{" "}
            responses already recorded.
          </DialogDescription>
        </DialogHeader>
        {campaign ? (
          <form onSubmit={submit} className="space-y-4">
            {error ? (
              <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="edit-campaignName">Campaign name</Label>
              <Input
                id="edit-campaignName"
                name="campaignName"
                defaultValue={campaign.campaignName}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  id="edit-category"
                  name="invitationCategory"
                  defaultValue={campaign.invitationCategory}
                >
                  {INVITATION_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-allocation">Allocations</Label>
                <Input
                  id="edit-allocation"
                  name="totalAllocations"
                  type="number"
                  min={Math.max(1, campaign.usedAllocations)}
                  max={100000}
                  defaultValue={campaign.totalAllocations}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-plus">Plus-ones</Label>
                <Input
                  id="edit-plus"
                  name="plusOnesAllowed"
                  type="number"
                  min={0}
                  max={20}
                  defaultValue={campaign.plusOnesAllowed}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-expires">Expires at</Label>
              <Input
                id="edit-expires"
                name="expiresAt"
                type="datetime-local"
                defaultValue={
                  campaign.expiresAt
                    ? new Date(campaign.expiresAt).toISOString().slice(0, 16)
                    : ""
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-message">Message</Label>
              <Textarea
                id="edit-message"
                name="message"
                rows={3}
                defaultValue={campaign.message ?? ""}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <LoadingButton type="submit" loading={loading}>
                Save changes
              </LoadingButton>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
