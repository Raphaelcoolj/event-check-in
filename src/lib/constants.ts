export const EVENT_CATEGORIES = [
  "Wedding",
  "Corporate",
  "Conference",
  "Private Dinner",
  "University",
  "Church",
  "Product Launch",
  "Networking",
  "Party",
  "Institutional",
  "Other",
] as const;

export const EVENT_STATUSES = [
  "draft",
  "published",
  "private",
  "completed",
  "cancelled",
] as const;

export const INVITATION_CATEGORIES = [
  "VIP",
  "General",
  "Speaker",
  "Staff",
  "Press",
  "Student",
  "Member",
  "Other",
] as const;

export const RSVP_STATUSES = [
  "pending",
  "accepted",
  "declined",
  "revoked",
] as const;

export const APPROVAL_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "not_required",
] as const;

export const CHECK_IN_STATUSES = ["not_checked_in", "checked_in"] as const;

export const CAMPAIGN_STATUSES = [
  "active",
  "exhausted",
  "expired",
  "revoked",
] as const;

export const STAFF_ROLES = ["manager", "gate_staff"] as const;

export const FIELD_TYPES = [
  "text",
  "email",
  "phone",
  "number",
  "select",
  "radio",
  "checkbox",
  "textarea",
] as const;

export const TIMEZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
] as const;

export const CURRENCY_NONE = "none";

export const GUEST_INVITATION_TYPES = [
  "public",
  "private_shared",
  "individual",
] as const;

export const CHECK_IN_METHODS = [
  "guest_self_service",
  "staff_assisted",
] as const;

export type EventStatus = (typeof EVENT_STATUSES)[number];
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export type RsvpStatus = (typeof RSVP_STATUSES)[number];
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];
export type StaffRole = (typeof STAFF_ROLES)[number];
export type GuestInvitationType = (typeof GUEST_INVITATION_TYPES)[number];
