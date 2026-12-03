"use client";

import * as React from "react";
import {
  Mail,
  MoreHorizontal,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingButton } from "@/components/loading-button";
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
import { formatDateTime } from "@/lib/date";

type StaffRow = {
  _id: string;
  name: string;
  email: string;
  role: "manager" | "gate_staff";
  status: "invited" | "active" | "revoked";
  invitedAt: string;
  acceptedAt: string | null;
};

export function TeamManager({
  eventId,
  owner,
}: {
  eventId: string;
  owner: { name: string; email: string };
}) {
  const [staff, setStaff] = React.useState<StaffRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [revokeTarget, setRevokeTarget] = React.useState<StaffRow | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/events/${eventId}/staff`);
      const json = (await response.json()) as {
        error?: string;
        staff?: StaffRow[];
      };
      if (!response.ok) {
        setError(json.error ?? "Could not load the event team.");
        return;
      }
      setStaff(json.staff ?? []);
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

  async function update(staffMember: StaffRow, payload: { role?: string; status?: string }) {
    setBusy(staffMember._id);
    try {
      const response = await fetch(`/api/staff/${staffMember._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(json.error ?? "Could not update the staff member.");
        return;
      }
      toast.success("Team access updated.");
      setRevokeTarget(null);
      load();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-sm text-muted-foreground">
          Managers can manage guests and invitations. Gate staff can view attendance
          and check guests in. Only the owner can change event settings.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} /> Refresh
          </Button>
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus /> Invite staff
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <Avatar name={owner.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{owner.name}</p>
            <p className="truncate text-xs text-muted-foreground">{owner.email}</p>
          </div>
          <StatusBadge status="owner" />
        </div>

        {!loading && staff.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No additional staff yet"
            description="Invite a manager to help with guests or a gate team to run the door."
            className="border-0 bg-transparent"
            action={
              <Button onClick={() => setInviteOpen(true)}>
                <UserPlus /> Invite staff
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {staff.map((member) => (
              <li
                key={member._id}
                className="flex flex-wrap items-center gap-3 px-5 py-4"
              >
                <Avatar name={member.name || member.email} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.name || member.email}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                  </p>
                </div>
                <StatusBadge status={member.role} />
                <StatusBadge status={member.status} />
                <p className="hidden text-[11px] text-muted-foreground sm:block">
                  Invited {formatDateTime(member.invitedAt)}
                </p>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Staff actions">
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() =>
                        update(member, {
                          role: member.role === "manager" ? "gate_staff" : "manager",
                        })
                      }
                    >
                      <ShieldCheck />
                      Make {member.role === "manager" ? "gate staff" : "manager"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      destructive
                      onSelect={() => setRevokeTarget(member)}
                    >
                      <Trash2 /> Revoke access
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </div>

      <InviteStaffDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        eventId={eventId}
        onInvited={() => {
          setInviteOpen(false);
          load();
        }}
      />

      <Dialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke team access?</DialogTitle>
            <DialogDescription>
              {revokeTarget?.name || revokeTarget?.email} will immediately lose access
              to this event. Their guest and invitation changes remain intact.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <LoadingButton
              variant="destructive"
              loading={busy === revokeTarget?._id}
              onClick={() =>
                revokeTarget && update(revokeTarget, { status: "revoked" })
              }
            >
              <Trash2 /> Revoke access
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InviteStaffDialog({
  open,
  onOpenChange,
  eventId,
  onInvited,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  onInvited: () => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) setError(null);
  }, [open]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/events/${eventId}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          name: data.get("name") ?? "",
          role: data.get("role"),
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Could not invite the staff member.");
        setLoading(false);
        return;
      }
      toast.success("Staff access granted.");
      onInvited();
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a staff member</DialogTitle>
          <DialogDescription>
            If they already have an account, access is granted immediately under
            their email. Otherwise the invitation is held until they register.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {error ? (
            <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="staff-email">Email address</Label>
            <Input
              id="staff-email"
              name="email"
              type="email"
              placeholder="teammate@example.com"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-name">Name (optional)</Label>
            <Input id="staff-name" name="name" placeholder="Ada Nwosu" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-role">Role</Label>
            <Select id="staff-role" name="role" defaultValue="gate_staff">
              <option value="gate_staff">
                Gate staff — attendance and check-in only
              </option>
              <option value="manager">
                Manager — guests, invitations and attendance
              </option>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={loading}>
              <Mail /> Grant access
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
