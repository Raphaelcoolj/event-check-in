"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/loading-button";
import { ImageUpload } from "@/components/media/image-upload";
import { EVENT_CATEGORIES, TIMEZONES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { FormField } from "@/models/types";

type InitialEvent = {
  id?: string;
  name: string;
  description: string;
  category: string;
  coverImageUrl: string;
  coverImagePublicId: string;
  logoUrl: string;
  logoPublicId: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  venueName: string;
  venueAddress: string;
  venueInstructions: string;
  maxGuests: number;
  maxPlusOnes: number;
  registrationAllocation: number;
  invitationAllocation: number;
  visibility: "public" | "private" | "unlisted";
  status: "draft" | "published" | "private" | "completed" | "cancelled";
  registrationSettings: {
    publicEnabled: boolean;
    privateEnabled: boolean;
    approvalMode: "auto" | "manual";
    deadline: string;
    waitlistEnabled: boolean;
    maxRegistrations: number;
    plusOnesAllowed: number;
    customFormFields: FormField[];
  };
  checkInSettings: {
    enabled: boolean;
    opensAt: string;
    closesAt: string;
  };
  branding: {
    accentColor: string;
    tagline: string;
  };
};

const DEFAULT: InitialEvent = {
  name: "",
  description: "",
  category: "Corporate",
  coverImageUrl: "",
  coverImagePublicId: "",
  logoUrl: "",
  logoPublicId: "",
  date: "",
  startTime: "18:00",
  endTime: "22:00",
  timezone: "Africa/Lagos",
  venueName: "",
  venueAddress: "",
  venueInstructions: "",
  maxGuests: 100,
  maxPlusOnes: 2,
  registrationAllocation: 0,
  invitationAllocation: 100,
  visibility: "unlisted",
  status: "draft",
  registrationSettings: {
    publicEnabled: false,
    privateEnabled: true,
    approvalMode: "auto",
    deadline: "",
    waitlistEnabled: false,
    maxRegistrations: 0,
    plusOnesAllowed: 1,
    customFormFields: [],
  },
  checkInSettings: {
    enabled: true,
    opensAt: "",
    closesAt: "",
  },
  branding: {
    accentColor: "#12533F",
    tagline: "",
  },
};

function toIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function splitDateTime(value: string): { date: string; time: string } {
  const [date = "", time = ""] = value.split("T");
  return { date: date.slice(0, 10), time: time.slice(0, 5) };
}

function toLocalInput(value: string): string {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function normalizeInitial(initial: InitialEvent): InitialEvent {
  return {
    ...initial,
    registrationSettings: {
      ...initial.registrationSettings,
      deadline: toLocalInput(initial.registrationSettings.deadline),
    },
    checkInSettings: {
      ...initial.checkInSettings,
      opensAt: toLocalInput(initial.checkInSettings.opensAt),
      closesAt: toLocalInput(initial.checkInSettings.closesAt),
    },
  };
}

function DateTimeField({
  id,
  label,
  value,
  onChange,
  helper,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
  className?: string;
}) {
  const initial = splitDateTime(value);
  const [date, setDate] = React.useState(initial.date);
  const [time, setTime] = React.useState(initial.time);

  React.useEffect(() => {
    const next = splitDateTime(value);
    setDate(next.date);
    setTime(next.time);
  }, [value]);

  function updateDate(nextDate: string) {
    setDate(nextDate);
    onChange(nextDate ? `${nextDate}T${time || "00:00"}` : "");
  }

  function updateTime(nextTime: string) {
    setTime(nextTime);
    if (date) onChange(`${date}T${nextTime || "00:00"}`);
  }

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-2">
        <Input
          id={id}
          type="date"
          value={date}
          onChange={(event) => updateDate(event.target.value)}
          aria-label={`${label} date`}
        />
        <Input
          type="time"
          value={time}
          onChange={(event) => updateTime(event.target.value)}
          disabled={!date}
          aria-label={`${label} time`}
        />
      </div>
      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
    </div>
  );
}

export function EventForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: InitialEvent;
}) {
  const router = useRouter();
  const [values, setValues] = React.useState<InitialEvent>(() =>
    normalizeInitial(initial ?? DEFAULT),
  );
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function set<K extends keyof InitialEvent>(key: K, value: InitialEvent[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function setCoverImage(url: string, publicId?: string) {
    setValues((current) => ({
      ...current,
      coverImageUrl: url,
      coverImagePublicId: publicId ?? "",
    }));
  }

  function setLogo(url: string, publicId?: string) {
    setValues((current) => ({
      ...current,
      logoUrl: url,
      logoPublicId: publicId ?? "",
    }));
  }

  function setRegistration<K extends keyof InitialEvent["registrationSettings"]>(
    key: K,
    value: InitialEvent["registrationSettings"][K],
  ) {
    setValues((current) => ({
      ...current,
      registrationSettings: { ...current.registrationSettings, [key]: value },
    }));
  }

  function setCheckIn<K extends keyof InitialEvent["checkInSettings"]>(
    key: K,
    value: InitialEvent["checkInSettings"][K],
  ) {
    setValues((current) => ({
      ...current,
      checkInSettings: { ...current.checkInSettings, [key]: value },
    }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (values.registrationAllocation + values.invitationAllocation > values.maxGuests) {
      setError(
        "Registration and invitation allocations cannot add up to more than the event capacity.",
      );
      return;
    }
    if (
      values.checkInSettings.opensAt &&
      values.checkInSettings.closesAt &&
      new Date(values.checkInSettings.opensAt) >= new Date(values.checkInSettings.closesAt)
    ) {
      setError("Check-in must close after it opens.");
      return;
    }

    setLoading(true);
    const payload = {
      name: values.name,
      description: values.description,
      category: values.category,
      coverImageUrl: values.coverImageUrl || null,
      coverImagePublicId: values.coverImagePublicId,
      logoUrl: values.logoUrl || null,
      logoPublicId: values.logoPublicId,
      date: values.date,
      startTime: values.startTime,
      endTime: values.endTime,
      timezone: values.timezone,
      venueName: values.venueName,
      venueAddress: values.venueAddress,
      venueInstructions: values.venueInstructions,
      maxGuests: values.maxGuests,
      maxPlusOnes: values.maxPlusOnes,
      registrationAllocation: values.registrationAllocation,
      invitationAllocation: values.invitationAllocation,
      visibility: values.visibility,
      status: values.status,
      registrationSettings: {
        publicEnabled: values.registrationSettings.publicEnabled,
        privateEnabled: values.registrationSettings.privateEnabled,
        approvalMode: values.registrationSettings.approvalMode,
        deadline: toIso(values.registrationSettings.deadline),
        waitlistEnabled: values.registrationSettings.waitlistEnabled,
        maxRegistrations: values.registrationSettings.maxRegistrations,
        plusOnesAllowed: values.registrationSettings.plusOnesAllowed,
        customFormFields: values.registrationSettings.customFormFields,
      },
      checkInSettings: {
        enabled: values.checkInSettings.enabled,
        opensAt: toIso(values.checkInSettings.opensAt),
        closesAt: toIso(values.checkInSettings.closesAt),
      },
      branding: values.branding,
    };

    try {
      const response = await fetch(
        mode === "create" ? "/api/events" : `/api/events/${values.id}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const json = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };
      if (!response.ok) {
        setError(json.error ?? "Could not save the event.");
        setLoading(false);
        return;
      }
      toast.success(mode === "create" ? "Event created." : "Event updated.");
      router.push(json.redirectTo ?? `/dashboard/events/${values.id}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error ? <Alert variant="error">{error}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Event basics</CardTitle>
          <CardDescription>
            The essentials guests will see on the invitation.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Event name</Label>
            <Input
              id="name"
              value={values.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="The Executive Evening"
              minLength={3}
              maxLength={160}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              id="category"
              value={values.category}
              onChange={(event) => set("category", event.target.value)}
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Event status</Label>
            <Select
              id="status"
              value={values.status}
              onChange={(event) =>
                set("status", event.target.value as InitialEvent["status"])
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="private">Private</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={values.description}
              onChange={(event) => set("description", event.target.value)}
              placeholder="What should guests know before they arrive?"
              rows={4}
              maxLength={5000}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              value={values.branding.tagline}
              onChange={(event) =>
                set("branding", {
                  ...values.branding,
                  tagline: event.target.value,
                })
              }
              placeholder="An evening by invitation"
              maxLength={200}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="accentColor">Accent colour</Label>
            <div className="flex items-center gap-2">
              <input
                id="accentColor"
                type="color"
                value={values.branding.accentColor}
                onChange={(event) =>
                  set("branding", {
                    ...values.branding,
                    accentColor: event.target.value,
                  })
                }
                className="h-11 w-12 cursor-pointer rounded-lg border border-input bg-card p-1"
                aria-label="Accent colour picker"
              />
              <Input
                value={values.branding.accentColor}
                onChange={(event) =>
                  set("branding", {
                    ...values.branding,
                    accentColor: event.target.value,
                  })
                }
                pattern="^#[0-9a-fA-F]{6}$"
                className="font-mono"
              />
            </div>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Cover image</Label>
            <ImageUpload
              kind="cover"
              value={values.coverImageUrl}
              onChange={setCoverImage}
            />
            <p className="text-xs text-muted-foreground">
              Recommended 16:7 · JPG, PNG or WebP · up to 5 MB.
            </p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Event logo</Label>
            <ImageUpload
              kind="logo"
              value={values.logoUrl}
              onChange={setLogo}
            />
            <p className="text-xs text-muted-foreground">
              Transparent PNG or WebP works best · up to 5 MB.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Date and venue</CardTitle>
          <CardDescription>
            When and where the event takes place.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="date">Event date</Label>
            <Input
              id="date"
              type="date"
              value={values.date}
              onChange={(event) => set("date", event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Select
              id="timezone"
              value={values.timezone}
              onChange={(event) => set("timezone", event.target.value)}
            >
              {TIMEZONES.map((timezone) => (
                <option key={timezone} value={timezone}>
                  {timezone}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="startTime">Start time</Label>
            <Input
              id="startTime"
              type="time"
              value={values.startTime}
              onChange={(event) => set("startTime", event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endTime">End time</Label>
            <Input
              id="endTime"
              type="time"
              value={values.endTime}
              onChange={(event) => set("endTime", event.target.value)}
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="venueName">Venue name</Label>
            <Input
              id="venueName"
              value={values.venueName}
              onChange={(event) => set("venueName", event.target.value)}
              placeholder="The Glasshouse"
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="venueAddress">Venue address</Label>
            <Input
              id="venueAddress"
              value={values.venueAddress}
              onChange={(event) => set("venueAddress", event.target.value)}
              placeholder="12 Marina Road, Lagos"
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="venueInstructions">Arrival instructions</Label>
            <Textarea
              id="venueInstructions"
              value={values.venueInstructions}
              onChange={(event) => set("venueInstructions", event.target.value)}
              placeholder="Use the east entrance and have your guest reference ready."
              rows={3}
              maxLength={1000}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Capacity and access</CardTitle>
          <CardDescription>
            Set the room size and how guests can find or receive the invitation.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="maxGuests">Maximum guests</Label>
            <Input
              id="maxGuests"
              type="number"
              min={1}
              max={100000}
              value={values.maxGuests}
              onChange={(event) => set("maxGuests", Number(event.target.value))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="maxPlusOnes">Maximum plus-ones per guest</Label>
            <Input
              id="maxPlusOnes"
              type="number"
              min={0}
              max={20}
              value={values.maxPlusOnes}
              onChange={(event) => set("maxPlusOnes", Number(event.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="visibility">Visibility</Label>
            <Select
              id="visibility"
              value={values.visibility}
              onChange={(event) =>
                set("visibility", event.target.value as InitialEvent["visibility"])
              }
            >
              <option value="unlisted">Unlisted — link only</option>
              <option value="public">Public — discoverable</option>
              <option value="private">Private — invitation only</option>
            </Select>
          </div>
          <details className="rounded-lg border border-border bg-muted/20 px-4 py-3 sm:col-span-2">
            <summary className="cursor-pointer text-sm font-medium">
              Advanced allocation
            </summary>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="registrationAllocation">
                  Public registration allocation
                </Label>
                <Input
                  id="registrationAllocation"
                  type="number"
                  min={0}
                  max={100000}
                  value={values.registrationAllocation}
                  onChange={(event) =>
                    set("registrationAllocation", Number(event.target.value))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  0 means public registration is limited only by capacity.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="invitationAllocation">Invitation allocation</Label>
                <Input
                  id="invitationAllocation"
                  type="number"
                  min={0}
                  max={100000}
                  value={values.invitationAllocation}
                  onChange={(event) =>
                    set("invitationAllocation", Number(event.target.value))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  0 means campaign creation is not capped.
                </p>
              </div>
            </div>
          </details>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registration rules</CardTitle>
          <CardDescription>
            Control who can respond and how approvals work.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-lg border border-border p-3.5">
            <input
              type="checkbox"
              checked={values.registrationSettings.publicEnabled}
              onChange={(event) =>
                setRegistration("publicEnabled", event.target.checked)
              }
              className="mt-0.5 h-4 w-4 rounded border-input text-primary"
            />
            <span>
              <span className="block text-sm font-medium">Public registration</span>
              <span className="block text-xs text-muted-foreground">
                Allow anyone with the public event link to respond.
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-lg border border-border p-3.5">
            <input
              type="checkbox"
              checked={values.registrationSettings.privateEnabled}
              onChange={(event) =>
                setRegistration("privateEnabled", event.target.checked)
              }
              className="mt-0.5 h-4 w-4 rounded border-input text-primary"
            />
            <span>
              <span className="block text-sm font-medium">Private invitations</span>
              <span className="block text-xs text-muted-foreground">
                Allow guests with a campaign link to register.
              </span>
            </span>
          </label>
          <div className="space-y-2">
            <Label htmlFor="approvalMode">Approval mode</Label>
            <Select
              id="approvalMode"
              value={values.registrationSettings.approvalMode}
              onChange={(event) =>
                setRegistration(
                  "approvalMode",
                  event.target.value as "auto" | "manual",
                )
              }
            >
              <option value="auto">Automatic approval</option>
              <option value="manual">Manual review</option>
            </Select>
            <p className="text-xs text-muted-foreground">
              Manual review withholds credentials until you approve the guest.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="plusOnesAllowed">Plus-ones allowed per response</Label>
            <Input
              id="plusOnesAllowed"
              type="number"
              min={0}
              max={20}
              value={values.registrationSettings.plusOnesAllowed}
              onChange={(event) =>
                setRegistration("plusOnesAllowed", Number(event.target.value))
              }
            />
          </div>
          <DateTimeField
            id="deadline"
            label="Registration deadline"
            value={values.registrationSettings.deadline}
            onChange={(value) => setRegistration("deadline", value)}
            helper="Guests cannot submit new responses after this date and time."
          />
          <div className="space-y-2">
            <Label htmlFor="maxRegistrations">Maximum registrations</Label>
            <Input
              id="maxRegistrations"
              type="number"
              min={0}
              max={100000}
              value={values.registrationSettings.maxRegistrations}
              onChange={(event) =>
                setRegistration("maxRegistrations", Number(event.target.value))
              }
            />
            <p className="text-xs text-muted-foreground">
              0 uses the event capacity instead.
            </p>
          </div>
          <label className="flex items-start gap-3 rounded-lg border border-border p-3.5 sm:col-span-2">
            <input
              type="checkbox"
              checked={values.registrationSettings.waitlistEnabled}
              onChange={(event) =>
                setRegistration("waitlistEnabled", event.target.checked)
              }
              className="mt-0.5 h-4 w-4 rounded border-input text-primary"
            />
            <span>
              <span className="block text-sm font-medium">Waitlist when full</span>
              <span className="block text-xs text-muted-foreground">
                Record interest after the allocation is exhausted. You can approve
                guests later.
              </span>
            </span>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Check-in window</CardTitle>
          <CardDescription>
            Choose when guest verification opens and closes. Leave the window blank
            to allow check-in for the full event.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-lg border border-border p-3.5 sm:col-span-2">
            <input
              type="checkbox"
              checked={values.checkInSettings.enabled}
              onChange={(event) => setCheckIn("enabled", event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-input text-primary"
            />
            <span>
              <span className="block text-sm font-medium">Enable check-in</span>
              <span className="block text-xs text-muted-foreground">
                Guests can verify themselves using the event QR and their personal
                credentials.
              </span>
            </span>
          </label>
          <DateTimeField
            id="opensAt"
            label="Opens"
            value={values.checkInSettings.opensAt}
            onChange={(value) => setCheckIn("opensAt", value)}
            helper="Leave blank to open immediately."
          />
          <DateTimeField
            id="closesAt"
            label="Closes"
            value={values.checkInSettings.closesAt}
            onChange={(value) => setCheckIn("closesAt", value)}
            helper="Leave blank to stay open."
          />
        </CardContent>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-2 border-t border-border bg-background/90 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <LoadingButton
          type="submit"
          loading={loading}
          className="w-full sm:w-auto"
        >
          {mode === "create" ? "Create event" : "Save changes"}
        </LoadingButton>
      </div>
    </form>
  );
}
