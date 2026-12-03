import Link from "next/link";
import { Brand } from "@/components/brand";

export function PublicShell({
  children,
  width = "default",
}: {
  children: React.ReactNode;
  width?: "default" | "narrow";
}) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <Link
            href="/credentials/recover"
            className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Recover credentials
          </Link>
        </div>
      </header>
      <main
        className={
          width === "narrow"
            ? "mx-auto w-full max-w-xl px-4 py-10 sm:px-6 sm:py-14"
            : "mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
        }
      >
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Create. Invite. Confirm. Verify. Enter.</p>
          <p>Event access managed by Access</p>
        </div>
      </footer>
    </div>
  );
}
