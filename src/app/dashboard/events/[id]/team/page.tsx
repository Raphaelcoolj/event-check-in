import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvent } from "@/lib/access";
import { PageHeader } from "@/components/page-header";
import { TeamManager } from "@/components/team/team-manager";
import { User } from "@/models/User";
import { dbConnect } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EventTeamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access || access.role !== "owner") notFound();

  await dbConnect();
  const owner = await User.findById(access.event.ownerId)
    .select("name email")
    .lean<{ name: string; email: string }>();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Event team"
        description="Give managers and gate staff only the access they need for this event."
      />
      <TeamManager
        eventId={id}
        owner={{
          name: owner?.name ?? user.name,
          email: owner?.email ?? user.email,
        }}
      />
    </div>
  );
}
