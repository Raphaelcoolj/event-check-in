import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canManageGuests, getAccessibleEvent } from "@/lib/access";
import { PageHeader } from "@/components/page-header";
import { QrAccess } from "@/components/qr/qr-access";

export const dynamic = "force-dynamic";

export default async function EventQrPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access || !canManageGuests(access.role)) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access point"
        title="Check-in QR"
        description="One code for the door. Guests scan it, then verify their personal reference and PIN."
      />
      <QrAccess
        eventId={id}
        eventName={access.event.name}
        checkInEnabled={access.event.checkInSettings.enabled}
      />
    </div>
  );
}
