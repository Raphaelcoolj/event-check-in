"use client";

import * as React from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CopyButton } from "@/components/copy-button";
import { LoadingButton } from "@/components/loading-button";

export function ForgotPasswordForm() {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [resetUrl, setResetUrl] = React.useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    setResetUrl(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email") }),
      });
      const json = (await response.json()) as {
        error?: string;
        message?: string;
        resetUrl?: string;
      };
      if (!response.ok) {
        setError(json.error ?? "Could not process the request.");
      } else {
        setMessage(json.message ?? "Check your email for the reset link.");
        setResetUrl(json.resetUrl ?? null);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (message) {
    return (
      <div className="space-y-5">
        <Alert variant="success" title="Request received">
          {message}
        </Alert>
        {resetUrl ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              MVP reset link
            </p>
            <p className="break-all rounded-lg bg-muted p-2 font-mono text-[11px] leading-relaxed">
              {resetUrl}
            </p>
            <div className="flex flex-wrap gap-2">
              <CopyButton value={resetUrl} label="Copy reset link" />
              <Button asChild variant="outline" size="sm">
                <Link href={resetUrl}>Open reset page</Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Email delivery is not connected in this MVP. Share this link with the
              account owner through a trusted channel.
            </p>
          </div>
        ) : null}
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error ? <Alert variant="error">{error}</Alert> : null}
      <div className="space-y-2">
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          spellCheck={false}
          autoCapitalize="none"
          placeholder="you@company.com"
          required
        />
      </div>
      <LoadingButton type="submit" className="w-full" size="lg" loading={loading}>
        Create reset link
      </LoadingButton>
      <Button asChild variant="ghost" className="w-full">
        <Link href="/login">Back to sign in</Link>
      </Button>
    </form>
  );
}
