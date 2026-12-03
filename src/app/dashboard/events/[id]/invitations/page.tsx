import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canManageGuests, getAccessibleEvent } from "@/lib/access";
import { PageHeader } from "@/components/page-header";
import { InvitationsManager } from "@/components/invitations/invitations-manager";
import { Alert } from "@/components/ui/alert";
import { getAppUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function EventInvitationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access || !canManageGuests(access.role)) notFound();
  const { event } = access;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Distribution"
        title="Invitations"
        description="Control who receives a link, how many responses each campaign allows and which category the guests belong to."
      />

      {!event.registrationSettings.privateEnabled ? (
        <Alert variant="warning" title="Private invitations are disabled">
          Private campaign links will be created, but guests cannot register until
          private registration is enabled in event settings.
        </Alert>
      ) : null}

      <InvitationsManager
        eventId={id}
        publicUrl={`${getAppUrl()}/e/${event.slug}`}
        invitationAllocation={event.capacity.invitationAllocation}
      />
    </div>
  );
}
