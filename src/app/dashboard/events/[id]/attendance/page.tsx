import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canManageGuests, getAccessibleEvent } from "@/lib/access";
import { PageHeader } from "@/components/page-header";
import { AttendanceBoard } from "@/components/attendance/attendance-board";

export const dynamic = "force-dynamic";

export default async function EventAttendancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="The door"
        title="Attendance"
        description="Watch arrivals update live, show the guest QR or verify someone manually."
      />
      <AttendanceBoard
        eventId={id}
        eventName={access.event.name}
        canManage={canManageGuests(access.role)}
      />
    </div>
  );
}
