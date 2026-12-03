"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { segment: "", label: "Overview" },
  { segment: "guests", label: "Guests" },
  { segment: "invitations", label: "Invitations" },
  { segment: "attendance", label: "Attendance" },
  { segment: "analytics", label: "Analytics" },
  { segment: "team", label: "Team" },
  { segment: "qr", label: "QR & access" },
  { segment: "settings", label: "Settings" },
];

export function EventTabs({
  eventId,
  role,
}: {
  eventId: string;
  role: "owner" | "manager" | "gate_staff";
}) {
  const pathname = usePathname();
  const base = `/dashboard/events/${eventId}`;

  const visible = TABS.filter((tab) => {
    if (role === "owner") return true;
    if (role === "manager") return !["settings", "team"].includes(tab.segment);
    return ["", "attendance"].includes(tab.segment);
  });

  return (
    <div className="overflow-x-auto border-b border-border">
      <nav className="flex min-w-max items-center gap-1" aria-label="Event sections">
        {visible.map((tab) => {
          const href = tab.segment ? `${base}/${tab.segment}` : base;
          const active =
            tab.segment === ""
              ? pathname === base
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={tab.segment || "overview"}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {active ? (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
