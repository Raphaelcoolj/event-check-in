import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth";
import { allowSignups } from "@/lib/env";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <AuthShell
      title="Create your workspace"
      description="Set up events, invitations and verified entry in a few minutes."
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      {allowSignups() ? (
        <RegisterForm />
      ) : (
        <Alert variant="warning" title="Sign-ups are closed">
          New organiser accounts are currently disabled. Ask the workspace owner for
          access.
        </Alert>
      )}
    </AuthShell>
  );
}
