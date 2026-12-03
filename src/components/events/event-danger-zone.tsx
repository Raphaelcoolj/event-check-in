"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/loading-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EventDangerZone({
  eventId,
  eventName,
  archived,
}: {
  eventId: string;
  eventName: string;
  archived: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState("");

  async function action(kind: "archive" | "duplicate") {
    setBusy(kind);
    try {
      const response = await fetch(
        kind === "archive"
          ? `/api/events/${eventId}/archive`
          : `/api/events/${eventId}/duplicate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body:
            kind === "archive"
              ? JSON.stringify({ archived: !archived })
              : undefined,
        },
      );
      const json = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };
      if (!response.ok) {
        toast.error(json.error ?? "Could not complete that action.");
        return;
      }
      if (kind === "duplicate") {
        toast.success("Event duplicated.");
        router.push(json.redirectTo ?? `/dashboard/events/${eventId}`);
        return;
      }
      toast.success(archived ? "Event restored." : "Event archived.");
      router.refresh();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteEvent() {
    setBusy("delete");
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
      });
      const json = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };
      if (!response.ok) {
        toast.error(json.error ?? "Could not delete the event.");
        setBusy(null);
        return;
      }
      toast.success("Event deleted.");
      router.push(json.redirectTo ?? "/dashboard/events");
      router.refresh();
    } catch {
      toast.error("Network error. Please try again.");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">Duplicate event</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a fresh draft with the same settings, venue and invitation rules.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => action("duplicate")}
          disabled={busy !== null}
        >
          <Copy /> Duplicate
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            {archived ? "Restore event" : "Archive event"}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {archived
              ? "Move this event back into your active workspace."
              : "Keep the data but remove the event from active workflows."}
          </p>
        </div>
        <LoadingButton
          variant="outline"
          loading={busy === "archive"}
          onClick={() => action("archive")}
          disabled={busy !== null && busy !== "archive"}
        >
          {archived ? <ArchiveRestore /> : <Archive />}
          {archived ? "Restore" : "Archive"}
        </LoadingButton>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-destructive">
            Delete event
          </h3>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Permanently remove the event, guests, campaigns, credentials and
            attendance records. This cannot be undone.
          </p>
        </div>
        <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
          <Trash2 /> Delete
        </Button>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{eventName}”?</DialogTitle>
            <DialogDescription>
              This removes every guest, invitation, credential and attendance record
              attached to the event. Type the event name to confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-confirmation">Event name</Label>
            <Input
              id="delete-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <LoadingButton
              variant="destructive"
              loading={busy === "delete"}
              disabled={confirmation !== eventName}
              onClick={deleteEvent}
            >
              <Trash2 /> Delete permanently
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
