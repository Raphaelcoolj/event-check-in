import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Pencil,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getAccessibleEvent } from "@/lib/access";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EventTabs } from "@/components/dashboard/event-tabs";
import { formatEventDate } from "@/lib/date";

export const metadata: Metadata = { title: "Event" };

export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const access = await getAccessibleEvent(id, user.id);
  if (!access) notFound();
  const { event, role } = access;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/dashboard/events">
            <ArrowLeft /> All events
          </Link>
        </Button>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={event.status} />
              <Badge variant="outline" className="normal-case tracking-normal">
                {event.category}
              </Badge>
              {role !== "owner" ? (
                <Badge variant="info" className="normal-case tracking-normal">
                  <ShieldCheck className="h-3 w-3" /> {role === "manager" ? "Manager" : "Gate staff"}
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              {event.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" />
                {formatEventDate(event.date)} · {event.startTime}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {event.venue.name || "Venue to be confirmed"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {role === "owner" ? (
              <Button asChild variant="outline">
                <Link href={`/dashboard/events/${id}/settings`}>
                  <Pencil /> Edit event
                </Link>
              </Button>
            ) : null}
            <Button asChild>
              <Link href={`/dashboard/events/${id}/qr`}>
                <QrCode /> Check-in QR
              </Link>
            </Button>
          </div>
        </div>

        <EventTabs eventId={id} role={role} />
      </div>

      {children}
    </div>
  );
}
