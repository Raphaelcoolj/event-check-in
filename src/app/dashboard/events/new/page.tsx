import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { EventForm } from "@/components/events/event-form";

export const metadata: Metadata = { title: "Create event" };

export default async function NewEventPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/dashboard/events">
            <ArrowLeft /> All events
          </Link>
        </Button>
      </div>
      <PageHeader
        eyebrow="New event"
        title="Create an event"
        description="Set the essentials now. You can publish, invite and generate the check-in QR once the details are right."
      />
      <EventForm mode="create" />
    </div>
  );
}
