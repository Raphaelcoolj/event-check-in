import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { CredentialRecoveryForm } from "@/components/public/credential-recovery-form";

export const metadata: Metadata = { title: "Recover guest credentials" };

export default function CredentialRecoveryPage() {
  return (
    <PublicShell width="narrow">
      <div className="mb-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <KeyRound className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
          Recover your credentials
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Lost your PIN or never received one? Enter the email on your registration
          and your guest reference. We will issue a new PIN immediately.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <CredentialRecoveryForm />
      </div>
    </PublicShell>
  );
}
