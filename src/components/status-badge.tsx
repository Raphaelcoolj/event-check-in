import { Badge } from "@/components/ui/badge";

const MAP: Record<
  string,
  { label: string; variant: "default" | "secondary" | "outline" | "success" | "warning" | "destructive" | "info" }
> = {
  draft: { label: "Draft", variant: "secondary" },
  published: { label: "Published", variant: "success" },
  private: { label: "Private", variant: "info" },
  completed: { label: "Completed", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  active: { label: "Active", variant: "success" },
  exhausted: { label: "Exhausted", variant: "warning" },
  expired: { label: "Expired", variant: "secondary" },
  revoked: { label: "Revoked", variant: "destructive" },
  pending: { label: "Pending", variant: "warning" },
  accepted: { label: "Accepted", variant: "success" },
  declined: { label: "Declined", variant: "destructive" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },
  not_required: { label: "No action", variant: "secondary" },
  checked_in: { label: "Checked in", variant: "success" },
  not_checked_in: { label: "Not arrived", variant: "secondary" },
  invited: { label: "Invited", variant: "warning" },
  manager: { label: "Manager", variant: "info" },
  gate_staff: { label: "Gate staff", variant: "secondary" },
  owner: { label: "Owner", variant: "default" },
  guest_self_service: { label: "Self-service", variant: "success" },
  staff_assisted: { label: "Staff assisted", variant: "info" },
};

export function StatusBadge({ status }: { status: string }) {
  const config = MAP[status] ?? { label: status, variant: "outline" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
