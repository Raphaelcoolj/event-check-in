import { format, formatDistanceToNowStrict, parseISO } from "date-fns";

export function formatEventDate(date: string): string {
  try {
    return format(parseISO(date), "EEE, d MMM yyyy");
  } catch {
    return date;
  }
}

export function formatEventDateLong(date: string): string {
  try {
    return format(parseISO(date), "EEEE, d MMMM yyyy");
  } catch {
    return date;
  }
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "d MMM yyyy, HH:mm");
}

export function formatTimeAgo(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return formatDistanceToNowStrict(date, { addSuffix: true });
}

export function todayIsoDate(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function combineDateAndTime(date: string, time: string): string {
  return `${date}T${time || "00:00"}:00`;
}

export function dateInputValue(value: string | Date | null | undefined): string {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "yyyy-MM-dd");
}

export function datetimeLocalValue(
  value: Date | string | null | undefined,
): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "yyyy-MM-dd'T'HH:mm");
}
