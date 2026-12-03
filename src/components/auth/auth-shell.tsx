import Link from "next/link";
import { Check, Fingerprint, ShieldCheck, Sparkles } from "lucide-react";
import { Brand } from "@/components/brand";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden bg-[#10241E] p-10 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 dot-grid opacity-[0.18]" aria-hidden="true" />
        <div
          className="absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-[#3F8F6E]/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative">
          <Brand tone="light" href="/" />
        </div>

        <div className="relative mt-auto max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
            Event access management
          </p>
          <h2 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.04em]">
            The calm way to run a door.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            Invitations, RSVPs, personal credentials and verified entry — held in
            one place and checked on the server.
          </p>

          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8FE3B8]/15 text-[#A9ECCA]">
                <Fingerprint className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium">Guest credential</p>
                <p className="text-[11px] text-white/45">Personal to each attendee</p>
              </div>
              <ShieldCheck className="ml-auto h-4 w-4 text-[#A9ECCA]" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/10 bg-[#0A1A15] px-3 py-2">
                <p className="text-[9px] uppercase tracking-[0.14em] text-white/40">
                  Reference
                </p>
                <p className="mt-1 font-mono text-xs font-semibold">SOB-8K29X</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0A1A15] px-3 py-2">
                <p className="text-[9px] uppercase tracking-[0.14em] text-white/40">
                  PIN
                </p>
                <p className="mt-1 font-mono text-xs tracking-[0.3em]">••••••</p>
              </div>
            </div>
          </div>

          <ul className="mt-8 space-y-2.5 text-sm text-white/55">
            {[
              "Every guest gets a unique reference and PIN",
              "One event QR for self-service check-in",
              "Attendance recorded only after confirmation",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8FE3B8]/12 text-[#A9ECCA]">
                  <Check className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-10 text-xs text-white/30">
          Create. Invite. Confirm. Verify. Enter.
        </p>
      </aside>

      <main className="flex min-h-dvh flex-col px-5 py-8 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link
            href="/"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Back to home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Access workspace
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em]">{title}</h1>
            {description ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {children}
          {footer ? <div className="mt-6">{footer}</div> : null}
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Need guest credentials?{" "}
          <Link href="/credentials/recover" className="font-medium text-primary hover:underline">
            Recover your PIN
          </Link>
        </p>
      </main>
    </div>
  );
}
