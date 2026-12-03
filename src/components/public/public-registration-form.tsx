"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CircleSlash,
  Clock3,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { LoadingButton } from "@/components/loading-button";
import type { FormField } from "@/models/types";
import { formatEventDateLong } from "@/lib/date";

type Outcome = {
  credentials: {
    reference: string;
    pin?: string;
    status: "active" | "pending" | "revoked";
  };
  attendeeCredentials: {
    fullName: string;
    reference: string;
    pin?: string;
    status: "active" | "pending" | "revoked";
  }[];
  pendingApproval: boolean;
  declined: boolean;
  event: {
    name: string;
    slug: string;
    date: string;
    startTime: string;
    timezone: string;
    venueName: string;
  };
};

export function PublicRegistrationForm({
  endpoint,
  eventName,
  eventDate,
  plusOnesAllowed,
  approvalMode,
  customFormFields,
  defaultName = "",
  defaultEmail = "",
  invitationMessage,
}: {
  endpoint: string;
  eventName: string;
  eventDate: string;
  plusOnesAllowed: number;
  approvalMode: "auto" | "manual";
  customFormFields: FormField[];
  defaultName?: string;
  defaultEmail?: string;
  invitationMessage?: string;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [details, setDetails] = React.useState<
    { path: string; message: string }[] | null
  >(null);
  const [rsvp, setRsvp] = React.useState<"accepted" | "declined">("accepted");
  const [plusOnes, setPlusOnes] = React.useState<{ fullName: string; email: string }[]>(
    [],
  );
  const [outcome, setOutcome] = React.useState<Outcome | null>(null);
  const [responses, setResponses] = React.useState<Record<string, unknown>>({});

  function setResponse(id: string, value: unknown) {
    setResponses((current) => ({ ...current, [id]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setDetails(null);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: data.get("fullName"),
          email: data.get("email"),
          phone: data.get("phone") ?? "",
          rsvpStatus: rsvp,
          customResponses: responses,
          plusOnes:
            rsvp === "accepted"
              ? plusOnes.filter((plus) => plus.fullName.trim().length >= 2)
              : [],
        }),
      });
      const json = (await response.json()) as {
        error?: string;
        code?: string;
        details?: { path: string; message: string }[];
        registration?: Outcome;
      };
      if (!response.ok) {
        setError(json.error ?? "Could not complete your response.");
        if (json.details) setDetails(json.details);
        return;
      }
      if (json.registration) {
        setOutcome(json.registration);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (outcome) {
    return <RegistrationSuccess outcome={outcome} rsvp={rsvp} />;
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {invitationMessage ? (
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            A note from the host
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">
            {invitationMessage}
          </p>
        </div>
      ) : null}

      <div className="space-y-3">
        <p className="text-sm font-medium">Will you attend?</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRsvp("accepted")}
            aria-pressed={rsvp === "accepted"}
            className={
              rsvp === "accepted"
                ? "flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/5 px-4 py-3 text-left"
                : "flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-primary/40"
            }
          >
            <span
              className={
                rsvp === "accepted"
                  ? "flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground"
                  : "flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground"
              }
            >
              <Check className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-medium">Accept</span>
              <span className="block text-xs text-muted-foreground">
                I will be there
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setRsvp("declined")}
            aria-pressed={rsvp === "declined"}
            className={
              rsvp === "declined"
                ? "flex items-center gap-2 rounded-xl border-2 border-foreground/30 bg-muted px-4 py-3 text-left"
                : "flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-left hover:border-foreground/20"
            }
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CircleSlash className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-medium">Decline</span>
              <span className="block text-xs text-muted-foreground">I cannot make it</span>
            </span>
          </button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <p className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
          {details?.length ? (
            <ul className="mt-1.5 list-inside list-disc text-xs">
              {details.map((detail) => (
                <li key={`${detail.path}-${detail.message}`}>{detail.message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="public-name">Full name</Label>
          <Input
            id="public-name"
            name="fullName"
            defaultValue={defaultName}
            autoComplete="name"
            minLength={2}
            maxLength={160}
            required
          />
          <p className="text-xs text-muted-foreground">
            Use the name on your invitation — it is checked at the door.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="public-email">Email address</Label>
          <Input
            id="public-email"
            name="email"
            type="email"
            defaultValue={defaultEmail}
            autoComplete="email"
            spellCheck={false}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="public-phone">Phone (optional)</Label>
          <Input
            id="public-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
          />
        </div>
      </div>

      {rsvp === "accepted" && customFormFields.length > 0 ? (
        <div className="space-y-4 rounded-xl border border-border p-4">
          <p className="text-sm font-semibold">A few details</p>
          {customFormFields
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((field) => (
              <div key={field.id} className="space-y-2">
                <Label htmlFor={`custom-${field.id}`}>
                  {field.label}
                  {field.required ? (
                    <span className="ml-1 text-destructive" aria-hidden="true">
                      *
                    </span>
                  ) : null}
                </Label>
                {renderField(field, responses[field.id], (value) =>
                  setResponse(field.id, value),
                )}
                {field.helpText ? (
                  <p className="text-xs text-muted-foreground">{field.helpText}</p>
                ) : null}
              </div>
            ))}
        </div>
      ) : null}

      {rsvp === "accepted" && plusOnesAllowed > 0 ? (
        <div className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Bringing anyone?</p>
              <p className="text-xs text-muted-foreground">
                Up to {plusOnesAllowed} plus-one{plusOnesAllowed === 1 ? "" : "s"}.
                Each person receives their own reference and PIN.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={plusOnes.length >= plusOnesAllowed}
              onClick={() =>
                setPlusOnes((current) => [...current, { fullName: "", email: "" }])
              }
            >
              <Plus /> Add
            </Button>
          </div>
          {plusOnes.map((plus, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input
                value={plus.fullName}
                onChange={(event) =>
                  setPlusOnes((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, fullName: event.target.value }
                        : item,
                    ),
                  )
                }
                placeholder={`Plus-one ${index + 1} name`}
                aria-label={`Plus-one ${index + 1} name`}
              />
              <Input
                value={plus.email}
                onChange={(event) =>
                  setPlusOnes((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, email: event.target.value }
                        : item,
                    ),
                  )
                }
                placeholder="Email (optional)"
                type="email"
                aria-label={`Plus-one ${index + 1} email`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  setPlusOnes((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
                aria-label="Remove plus-one"
              >
                <Minus />
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-start gap-2.5">
          {approvalMode === "manual" ? (
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            {approvalMode === "manual"
              ? "This event reviews registrations manually. You will receive a reference now, and your PIN once the organiser approves you."
              : "Your credentials are issued immediately after you respond. Keep your reference and PIN private — you will need both at the door."}
          </p>
        </div>
      </div>

      <LoadingButton type="submit" size="lg" className="w-full" loading={loading}>
        {rsvp === "accepted" ? (
          <>
            <CheckCircle2 /> Confirm attendance
          </>
        ) : (
          <>
            <CircleSlash /> Send my response
          </>
        )}
      </LoadingButton>
      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        Responding for {eventName} · {formatEventDateLong(eventDate)}. No account
        required.
      </p>
    </form>
  );
}

function renderField(
  field: FormField,
  value: unknown,
  onChange: (value: unknown) => void,
) {
  const id = `custom-${field.id}`;
  switch (field.type) {
    case "textarea":
      return (
        <Textarea
          id={id}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          required={field.required}
          rows={3}
        />
      );
    case "select":
      return (
        <Select
          id={id}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          required={field.required}
        >
          <option value="">Select an option</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      );
    case "radio":
      return (
        <div className="flex flex-wrap gap-2">
          {field.options.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name={id}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
                required={field.required}
                className="h-3.5 w-3.5 text-primary"
              />
              {option}
            </label>
          ))}
        </div>
      );
    case "checkbox": {
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="flex flex-wrap gap-2">
          {field.options.map((option) => {
            const checked = selected.includes(option);
            return (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <input
                  type="checkbox"
                  value={option}
                  checked={checked}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selected, option]
                        : selected.filter((item) => item !== option),
                    )
                  }
                  className="h-3.5 w-3.5 rounded text-primary"
                />
                {option}
              </label>
            );
          })}
        </div>
      );
    }
    case "number":
      return (
        <Input
          id={id}
          type="number"
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          required={field.required}
        />
      );
    case "email":
      return (
        <Input
          id={id}
          type="email"
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          required={field.required}
        />
      );
    case "phone":
      return (
        <Input
          id={id}
          type="tel"
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          required={field.required}
        />
      );
    default:
      return (
        <Input
          id={id}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          required={field.required}
        />
      );
  }
}

function RegistrationSuccess({
  outcome,
  rsvp,
}: {
  outcome: Outcome;
  rsvp: "accepted" | "declined";
}) {
  if (outcome.declined || rsvp === "declined") {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-card sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <CircleSlash className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight">
          Your response is recorded
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Thank you for letting the host know. You will not receive entry
          credentials for this event.
        </p>
        <p className="mt-4 text-sm font-medium">{outcome.event.name}</p>
        <p className="text-xs text-muted-foreground">
          {formatEventDateLong(outcome.event.date)} · {outcome.event.startTime}
        </p>
      </div>
    );
  }

  if (outcome.pendingApproval) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-warning/15 text-warning">
            <Clock3 className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            Registration received
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Your response is awaiting approval from the organiser. Keep this
            reference safe — you will need it to recover your PIN once approved.
          </p>
        </div>
        <div className="mt-6 rounded-xl border border-border bg-background/60 p-4 text-center">
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Guest reference
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-wide">
            {outcome.credentials.reference}
          </p>
          <CopyButton
            className="mt-3"
            value={outcome.credentials.reference}
            label="Copy reference"
          />
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
          <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Once approved, visit the credential recovery page with your email and this
          reference to receive your PIN.
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button asChild className="flex-1">
            <Link href="/credentials/recover">Recover credentials</Link>
          </Button>
          <Button asChild variant="outline" className="flex-1">
            <Link href={`/e/${outcome.event.slug}`}>Back to event</Link>
          </Button>
        </div>
      </div>
    );
  }

  const allCredentials = outcome.attendeeCredentials.filter(
    (entry) => entry.pin || entry.reference,
  );
  const copyValue = allCredentials
    .map((entry) => `${entry.fullName} — ${entry.reference} / PIN ${entry.pin ?? "—"}`)
    .join("\n");

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <Badge variant="success" className="mt-4">
          <Sparkles className="h-3 w-3" /> You are on the list
        </Badge>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          Your credentials are ready
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Keep these private. At the door, scan the event QR and enter your personal
          reference, PIN and full name.
        </p>
      </div>

      <div className="mt-6 space-y-3">
        {allCredentials.map((entry) => (
          <div
            key={entry.reference}
            className="rounded-xl border border-border bg-background/60 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{entry.fullName}</p>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Guest credential
                </p>
              </div>
              <Ticket className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-muted/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Reference
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold">
                  {entry.reference}
                </p>
              </div>
              <div className="rounded-lg bg-muted/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  PIN
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold tracking-[0.2em]">
                  {entry.pin ?? "Pending"}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <CopyButton
          value={copyValue}
          label="Copy all credentials"
          className="flex-1"
        />
        <Button asChild variant="outline" className="flex-1">
          <Link href={`/e/${outcome.event.slug}`}>Back to event</Link>
        </Button>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/10 p-3 text-xs text-muted-foreground">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
        Your PIN is shown now and is stored only as a hash. If you lose it, use the
        credential recovery page with your email and reference to generate a new one.
      </div>

      <div className="mt-5">
        <Button asChild className="w-full">
          <Link href="/credentials/recover">Save or recover later</Link>
        </Button>
      </div>
    </div>
  );
}
