"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from "@/components/ui/table";
import { INVITATION_CATEGORIES } from "@/lib/constants";
import { formatDateTime } from "@/lib/date";
import { formatNumber } from "@/lib/utils";

type GuestRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  guestReference: string;
  invitationType: string;
  invitationCategory: string;
  campaignId: string | null;
  campaignName: string | null;
  rsvpStatus: string;
  approvalStatus: string;
  credentialStatus: string;
  checkInStatus: string;
  checkedInAt: string | null;
  attendeeType: "primary" | "plus_one";
  createdAt: string;
};

type Pagination = { page: number; limit: number; total: number; pages: number };

type Credential = { reference: string; pin: string; name?: string };

export function GuestsManager({
  eventId,
  plusOnesAllowed,
  initialCategory = "General",
}: {
  eventId: string;
  plusOnesAllowed: number;
  initialCategory?: string;
}) {
  const [rows, setRows] = React.useState<GuestRow[]>([]);
  const [pagination, setPagination] = React.useState<Pagination>({
    page: 1,
    limit: 25,
    total: 0,
    pages: 1,
  });
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [rsvp, setRsvp] = React.useState("");
  const [approval, setApproval] = React.useState("");
  const [checkin, setCheckin] = React.useState("");
  const [source, setSource] = React.useState("");
  const [sort, setSort] = React.useState("newest");
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [addOpen, setAddOpen] = React.useState(false);
  const [credentials, setCredentials] = React.useState<{
    title: string;
    entries: Credential[];
  } | null>(null);
  const [actionBusy, setActionBusy] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
        sort,
      });
      if (debounced) params.set("search", debounced);
      if (rsvp) params.set("rsvp", rsvp);
      if (approval) params.set("approval", approval);
      if (checkin) params.set("checkin", checkin);
      if (source) params.set("source", source);

      try {
        const response = await fetch(
          `/api/events/${eventId}/guests?${params.toString()}`,
          { signal: controller.signal },
        );
        const json = (await response.json()) as {
          error?: string;
          guests?: GuestRow[];
          pagination?: Pagination;
        };
        if (!response.ok) {
          setError(json.error ?? "Could not load guests.");
          return;
        }
        setRows(json.guests ?? []);
        if (json.pagination) setPagination(json.pagination);
      } catch (caught) {
        if ((caught as Error).name !== "AbortError") {
          setError("Network error. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [eventId, debounced, rsvp, approval, checkin, source, sort, page, refreshKey]);

  function refresh() {
    setRefreshKey((value) => value + 1);
  }

  async function runAction(
    guest: GuestRow,
    action: "approve" | "reject" | "revoke" | "regenerate",
  ) {
    if (
      (action === "reject" || action === "revoke") &&
      !window.confirm(
        action === "revoke"
          ? `Revoke ${guest.fullName}'s invitation? Their credentials will stop working.`
          : `Reject ${guest.fullName}'s registration?`,
      )
    ) {
      return;
    }
    setActionBusy(guest.id);
    try {
      const response = await fetch(`/api/guests/${guest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await response.json()) as {
        error?: string;
        pin?: string;
        guestReference?: string;
      };
      if (!response.ok) {
        toast.error(json.error ?? "Could not update the guest.");
        return;
      }
      if ((action === "approve" || action === "regenerate") && json.pin) {
        setCredentials({
          title:
            action === "approve"
              ? "Guest approved — new credentials"
              : "Credentials regenerated",
          entries: [
            {
              reference: json.guestReference ?? guest.guestReference,
              pin: json.pin,
              name: guest.fullName,
            },
          ],
        });
      } else {
        toast.success(
          action === "approve"
            ? "Guest approved."
            : action === "reject"
              ? "Registration rejected."
              : action === "revoke"
                ? "Invitation revoked."
                : "Credentials regenerated.",
        );
      }
      refresh();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setActionBusy(null);
    }
  }

  const hasFilters = Boolean(
    search || rsvp || approval || checkin || source || sort !== "newest",
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or reference"
            className="pl-9"
            aria-label="Search guests"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href={`/api/events/${eventId}/guests/export`}>
              <Download /> Export CSV
            </a>
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <UserPlus /> Add guest
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={rsvp}
          onChange={(event) => {
            setRsvp(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by RSVP"
          className="h-9 w-auto min-w-[130px] text-xs"
        >
          <option value="">All RSVPs</option>
          <option value="accepted">Accepted</option>
          <option value="pending">Pending</option>
          <option value="declined">Declined</option>
          <option value="revoked">Revoked</option>
        </Select>
        <Select
          value={approval}
          onChange={(event) => {
            setApproval(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by approval"
          className="h-9 w-auto min-w-[140px] text-xs"
        >
          <option value="">All approvals</option>
          <option value="pending">Pending review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="not_required">No approval</option>
        </Select>
        <Select
          value={checkin}
          onChange={(event) => {
            setCheckin(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by attendance"
          className="h-9 w-auto min-w-[140px] text-xs"
        >
          <option value="">All attendance</option>
          <option value="checked_in">Checked in</option>
          <option value="not_checked_in">Not arrived</option>
        </Select>
        <Select
          value={source}
          onChange={(event) => {
            setSource(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by source"
          className="h-9 w-auto min-w-[130px] text-xs"
        >
          <option value="">All sources</option>
          <option value="public">Public</option>
          <option value="private_shared">Private shared</option>
          <option value="individual">Individual</option>
        </Select>
        <Select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          aria-label="Sort guests"
          className="h-9 w-auto min-w-[120px] text-xs"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
          <option value="status">RSVP status</option>
        </Select>
        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setRsvp("");
              setApproval("");
              setCheckin("");
              setSource("");
              setSort("newest");
              setPage(1);
            }}
          >
            <X /> Clear
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={refresh}
          aria-label="Refresh guests"
          className="ml-auto"
        >
          <RefreshCw className={loading ? "animate-spin" : undefined} />
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {!loading && rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={hasFilters ? "No guests match these filters" : "No guests yet"}
          description={
            hasFilters
              ? "Adjust the filters or clear the search to see more guests."
              : "Guests appear here as they register, or add someone manually."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setRsvp("");
                  setApproval("");
                  setCheckin("");
                  setSource("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setAddOpen(true)}>
                <UserPlus /> Add guest
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <TableWrapper className="rounded-none border-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guest</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>RSVP</TableHead>
                  <TableHead>Approval</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && rows.length === 0 ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={7}>
                        <div className="h-9 animate-pulse rounded-md bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  rows.map((guest) => (
                    <TableRow key={guest.id}>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {guest.fullName}
                              {guest.attendeeType === "plus_one" ? (
                                <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                                  plus-one
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {guest.email || guest.phone || "No contact"}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                              {guest.guestReference}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {guest.invitationCategory}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {guest.campaignName ??
                          (guest.invitationType === "public"
                            ? "Public"
                            : guest.invitationType === "individual"
                              ? "Individual"
                              : "Private link")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={guest.rsvpStatus} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={guest.approvalStatus} />
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <StatusBadge status={guest.checkInStatus} />
                          {guest.checkedInAt ? (
                            <p className="text-[10px] text-muted-foreground">
                              {formatDateTime(guest.checkedInAt)}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${guest.fullName}`}
                              disabled={actionBusy === guest.id}
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {guest.approvalStatus === "pending" ? (
                              <DropdownMenuItem
                                onSelect={() => runAction(guest, "approve")}
                              >
                                <UserCheck /> Approve & issue PIN
                              </DropdownMenuItem>
                            ) : null}
                            {guest.approvalStatus === "pending" ? (
                              <DropdownMenuItem
                                destructive
                                onSelect={() => runAction(guest, "reject")}
                              >
                                <X /> Reject registration
                              </DropdownMenuItem>
                            ) : null}
                            {guest.approvalStatus !== "pending" ? (
                              <DropdownMenuItem
                                onSelect={() => runAction(guest, "regenerate")}
                              >
                                <KeyRound /> Regenerate PIN
                              </DropdownMenuItem>
                            ) : null}
                            {guest.rsvpStatus !== "revoked" ? (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  destructive
                                  onSelect={() => runAction(guest, "revoke")}
                                >
                                  <Trash2 /> Revoke invitation
                                </DropdownMenuItem>
                              </>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableWrapper>

          <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {formatNumber(pagination.total)} guest
              {pagination.total === 1 ? "" : "s"} · page {pagination.page} of{" "}
              {pagination.pages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.pages || loading}
                onClick={() => setPage((value) => Math.min(pagination.pages, value + 1))}
              >
                Next <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      )}

      <AddGuestDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        eventId={eventId}
        plusOnesAllowed={plusOnesAllowed}
        initialCategory={initialCategory}
        onCreated={(entries) => {
          setAddOpen(false);
          if (entries.length) {
            setCredentials({ title: "Guest credentials", entries });
          }
          refresh();
        }}
      />

      <CredentialsDialog
        value={credentials}
        onClose={() => setCredentials(null)}
      />
    </div>
  );
}

function AddGuestDialog({
  open,
  onOpenChange,
  eventId,
  plusOnesAllowed,
  initialCategory,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  plusOnesAllowed: number;
  initialCategory: string;
  onCreated: (entries: Credential[]) => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [plusOnes, setPlusOnes] = React.useState<{ fullName: string; email: string }[]>(
    [],
  );

  React.useEffect(() => {
    if (open) {
      setPlusOnes([]);
      setError(null);
    }
  }, [open]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await fetch(`/api/events/${eventId}/guests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: data.get("fullName"),
          email: data.get("email"),
          phone: data.get("phone"),
          invitationCategory: data.get("invitationCategory"),
          plusOnes: plusOnes.filter((plus) => plus.fullName.trim().length >= 2),
        }),
      });
      const json = (await response.json()) as {
        error?: string;
        pins?: Record<string, string>;
        attendees?: { fullName: string; guestReference: string }[];
      };
      if (!response.ok) {
        setError(json.error ?? "Could not add the guest.");
        setLoading(false);
        return;
      }
      const entries = (json.attendees ?? []).map((guest) => ({
        name: guest.fullName,
        reference: guest.guestReference,
        pin: json.pins?.[guest.guestReference] ?? "",
      }));
      toast.success("Guest added and credentials issued.");
      onCreated(entries.filter((entry) => entry.pin));
      form.reset();
      setPlusOnes([]);
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add a guest manually</DialogTitle>
          <DialogDescription>
            The guest is approved immediately and receives a reference and PIN.
            Share the credentials with them directly.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          {error ? (
            <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="guest-name">Full name</Label>
              <Input id="guest-name" name="fullName" required minLength={2} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="guest-email">Email</Label>
              <Input id="guest-email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="guest-phone">Phone (optional)</Label>
              <Input id="guest-phone" name="phone" type="tel" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="guest-category">Invitation category</Label>
              <Select
                id="guest-category"
                name="invitationCategory"
                defaultValue={initialCategory}
              >
                {INVITATION_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {plusOnesAllowed > 0 ? (
            <div className="space-y-3 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Plus-ones</p>
                  <p className="text-xs text-muted-foreground">
                    Up to {plusOnesAllowed} · each receives their own credentials.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={plusOnes.length >= plusOnesAllowed}
                  onClick={() =>
                    setPlusOnes((current) => [...current, { fullName: "", email: "" }])
                  }
                >
                  <Plus /> Add
                </Button>
              </div>
              {plusOnes.map((plus, index) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Input
                    value={plus.fullName}
                    onChange={(event) =>
                      setPlusOnes((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, fullName: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Plus-one name"
                    aria-label={`Plus-one ${index + 1} name`}
                  />
                  <Input
                    value={plus.email}
                    onChange={(event) =>
                      setPlusOnes((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, email: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Email (optional)"
                    type="email"
                    aria-label={`Plus-one ${index + 1} email`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove plus-one"
                    onClick={() =>
                      setPlusOnes((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={loading}>
              <UserPlus /> Add guest
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CredentialsDialog({
  value,
  onClose,
}: {
  value: { title: string; entries: Credential[] } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(value)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{value?.title ?? "Guest credentials"}</DialogTitle>
          <DialogDescription>
            The PIN is shown once. Share it privately with the guest. They can
            recover a new PIN later with their email and guest reference.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {value?.entries.map((entry) => (
            <div
              key={`${entry.reference}-${entry.pin}`}
              className="rounded-xl border border-border bg-background/60 p-3"
            >
              {entry.name ? (
                <p className="mb-2 text-sm font-medium">{entry.name}</p>
              ) : null}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-muted/60 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Reference
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    {entry.reference}
                  </p>
                </div>
                <div className="rounded-lg bg-muted/60 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    PIN
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tracking-[0.2em]">
                    {entry.pin}
                  </p>
                </div>
              </div>
              <CopyButton
                className="mt-2 w-full"
                value={`Guest reference: ${entry.reference}\nPIN: ${entry.pin}`}
                label="Copy credentials"
              />
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
