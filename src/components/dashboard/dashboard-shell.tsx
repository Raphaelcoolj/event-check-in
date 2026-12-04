"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLinkStatus } from "next/link";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Plus,
  Settings,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import type { SafeUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/events", label: "Events", icon: CalendarDays },
  { href: "/dashboard/invitations", label: "Invitations", icon: Mail },
  { href: "/dashboard/guests", label: "Guests", icon: Users },
  { href: "/dashboard/attendance", label: "Attendance", icon: CheckCircle2 },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/team", label: "Team", icon: Ticket },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin" /> : null;
}

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardShell({
  user,
  children,
}: {
  user: SafeUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Dashboard">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4",
                active ? "text-primary-foreground" : "text-fog group-hover:text-foreground",
              )}
            />
            {item.label}
            {item.href === "/dashboard/attendance" ? (
              <span
                className={cn(
                  "ml-auto h-1.5 w-1.5 rounded-full",
                  active ? "bg-primary-foreground/80" : "bg-success",
                )}
                aria-hidden="true"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-lg border border-transparent p-2 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {initials(user.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Signed in as {user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings">
            <Settings /> Account settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={logout}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only z-[60] rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-card/70 backdrop-blur lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <BrandMark />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-none tracking-tight">Access</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Event control
            </p>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
          <Button asChild className="w-full justify-start" size="sm">
            <Link href="/dashboard/events/new">
              <Plus /> Create event <LinkPending />
            </Link>
          </Button>
          {nav}
          <div className="mt-auto space-y-3">
            <div className="rounded-xl border border-border bg-background/60 p-3">
              <div className="flex items-center gap-2">
                <span className="live-dot" />
                <p className="text-xs font-medium">Live check-in ready</p>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Event QR codes update attendance in real time.
              </p>
            </div>
            {account}
          </div>
        </div>
      </aside>

      {open ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div
            id="mobile-navigation"
            className="absolute inset-y-0 left-0 flex w-[min(88vw,20rem)] flex-col border-r border-border bg-card shadow-lift"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
              <span className="flex items-center gap-2">
                <BrandMark />
                <span className="text-sm font-semibold tracking-tight">Access</span>
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X />
              </Button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3 py-4">
              <Button asChild size="sm" className="w-full justify-start">
                <Link href="/dashboard/events/new">
                  <Plus /> Create event <LinkPending />
                </Link>
              </Button>
              {nav}
              <div className="mt-auto pt-4">{account}</div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-haspopup="dialog"
          >
            <Menu />
          </Button>

          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <Badge variant="outline" className="gap-1.5 normal-case tracking-normal">
              <span className="live-dot" />
              Access OS
            </Badge>
            <span className="text-sm text-muted-foreground">
              Create. Invite. Confirm. Verify. Enter.
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <Link href="/dashboard/events/new">
                <Plus /> New event
              </Link>
            </Button>
            <Button asChild variant="outline" size="icon-sm" className="sm:hidden">
              <Link href="/dashboard/events/new" aria-label="New event">
                <Plus />
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard/attendance">
                <CheckCircle2 /> Attendance
              </Link>
            </Button>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function BrandMark() {
  return (
    <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-primary text-primary-foreground">
      <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border border-primary-foreground/30" />
      <CheckCircle2 className="h-4 w-4" />
    </span>
  );
}
