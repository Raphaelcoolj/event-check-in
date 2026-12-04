import { z } from "zod";
import {
  EVENT_CATEGORIES,
  FIELD_TYPES,
  INVITATION_CATEGORIES,
  STAFF_ROLES,
} from "@/lib/constants";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Enter a valid email address.")
  .max(200)
  .email("Enter a valid email address.");

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Password is too long.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name is too short.")
  .max(120, "Name is too long.");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20, "Reset link is invalid."),
  password: passwordSchema,
});

const imageUrl = z
  .string()
  .max(2000)
  .refine(
    (value) => /^https?:\/\//.test(value) || /^\/[^\s]+$/.test(value),
    "Enter a valid image URL.",
  );

export const accountUpdateSchema = z
  .object({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
    profileImageUrl: imageUrl.nullable().optional(),
    currentPassword: z.string().max(128).optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: "Enter your current password to change your password.",
    path: ["currentPassword"],
  })
  .refine((data) => !data.newPassword || data.newPassword !== data.currentPassword, {
    message: "Choose a password different from your current one.",
    path: ["newPassword"],
  });

const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  });

const optionalUrl = z
  .union([imageUrl, z.literal(""), z.null()])
  .optional()
  .transform((value) => (value ? value : null));

export const formFieldSchema = z
  .object({
    id: z.string().min(1).max(80),
    type: z.enum(FIELD_TYPES),
    label: z.string().trim().min(1, "Field label is required.").max(160),
    placeholder: z.string().max(200).optional().default(""),
    helpText: z.string().max(300).optional().default(""),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1).max(120)).max(40).default([]),
    order: z.number().int().min(0).max(200).default(0),
  })
  .superRefine((field, ctx) => {
    if (
      ["select", "radio", "checkbox"].includes(field.type) &&
      field.options.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Add at least one option for choice fields.",
        path: ["options"],
      });
    }
  });

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time (HH:MM).");

export const eventInputSchema = z.object({
  name: z.string().trim().min(3, "Event name is too short.").max(160),
  description: z.string().max(5000).optional().default(""),
  category: z.enum(EVENT_CATEGORIES),
  coverImageUrl: optionalUrl,
  coverImagePublicId: z.string().max(300).optional().default(""),
  logoUrl: optionalUrl,
  logoPublicId: z.string().max(300).optional().default(""),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid event date."),
  startTime: timeSchema,
  endTime: timeSchema,
  timezone: z.string().trim().min(1).max(80),
  venueName: z.string().trim().min(1, "Venue name is required.").max(200),
  venueAddress: z.string().trim().min(1, "Venue address is required.").max(500),
  venueInstructions: z.string().max(1000).optional().default(""),
  maxGuests: z.coerce.number().int().min(1).max(100000),
  maxPlusOnes: z.coerce.number().int().min(0).max(20),
  registrationAllocation: z.coerce.number().int().min(0).max(100000),
  invitationAllocation: z.coerce.number().int().min(0).max(100000),
  visibility: z.enum(["public", "private", "unlisted"]),
  status: z
    .enum(["draft", "published", "private", "completed", "cancelled"])
    .optional(),
  registrationSettings: z.object({
    publicEnabled: z.boolean().default(false),
    privateEnabled: z.boolean().default(true),
    approvalMode: z.enum(["auto", "manual"]).default("auto"),
    deadline: optionalDate,
    waitlistEnabled: z.boolean().default(false),
    maxRegistrations: z.coerce.number().int().min(0).max(100000).default(0),
    plusOnesAllowed: z.coerce.number().int().min(0).max(20).default(1),
    customFormFields: z.array(formFieldSchema).max(40).default([]),
  }),
  checkInSettings: z.object({
    enabled: z.boolean().default(true),
    opensAt: optionalDate,
    closesAt: optionalDate,
  }),
  branding: z
    .object({
      accentColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour.")
        .default("#12533F"),
      tagline: z.string().max(200).optional().default(""),
    })
    .default({ accentColor: "#12533F", tagline: "" }),
});

export const eventUpdateSchema = eventInputSchema.partial();

export const campaignCreateSchema = z
  .object({
    kind: z.enum(["shared", "individual"]).default("shared"),
    campaignName: z.string().trim().min(2, "Campaign name is too short.").max(160),
    invitationCategory: z.enum(INVITATION_CATEGORIES),
    totalAllocations: z.coerce.number().int().min(1).max(100000),
    plusOnesAllowed: z.coerce.number().int().min(0).max(20).default(0),
    expiresAt: optionalDate,
    message: z.string().max(2000).optional().default(""),
    recipientName: z.string().trim().max(160).optional().default(""),
    recipientEmail: z.union([emailSchema, z.literal("")]).optional().default(""),
    recipientPhone: z.string().trim().max(40).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "individual") {
      if (!data.recipientName) {
        ctx.addIssue({
          code: "custom",
          message: "Recipient name is required for individual invitations.",
          path: ["recipientName"],
        });
      }
      if (data.totalAllocations !== 1) {
        ctx.addIssue({
          code: "custom",
          message: "Individual invitations allow exactly one response.",
          path: ["totalAllocations"],
        });
      }
    }
  });

export const campaignUpdateSchema = z.object({
  campaignName: z.string().trim().min(2).max(160).optional(),
  invitationCategory: z.enum(INVITATION_CATEGORIES).optional(),
  totalAllocations: z.coerce.number().int().min(1).max(100000).optional(),
  plusOnesAllowed: z.coerce.number().int().min(0).max(20).optional(),
  expiresAt: optionalDate,
  message: z.string().max(2000).optional(),
});

export const plusOneSchema = z.object({
  fullName: z.string().trim().min(2, "Plus-one name is too short.").max(160),
  email: z.union([emailSchema, z.literal("")]).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
});

export const registrationSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  phone: z.string().trim().max(40).optional().default(""),
  rsvpStatus: z.enum(["accepted", "declined"]).default("accepted"),
  customResponses: z.record(z.string(), z.unknown()).default({}),
  plusOnes: z.array(plusOneSchema).max(20).default([]),
});

export const manualGuestSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  phone: z.string().trim().max(40).optional().default(""),
  invitationCategory: z.enum(INVITATION_CATEGORIES).default("General"),
  plusOnes: z.array(plusOneSchema).max(20).default([]),
});

export const guestActionSchema = z.object({
  action: z.enum(["approve", "reject", "revoke", "regenerate"]),
});

export const checkInVerifySchema = z.object({
  eventToken: z.string().trim().min(20, "Check-in link is invalid.").max(200),
  guestReference: z.string().trim().min(4, "Enter your guest reference.").max(20),
  pin: z.string().regex(/^\d{6}$/, "Enter your 6-digit PIN."),
  fullName: z.string().trim().min(2, "Enter your full name.").max(160),
});

export const assistedCheckInSchema = z.object({
  eventId: z.string().min(10),
  guestReference: z.string().trim().min(4).max(20),
  pin: z.string().regex(/^\d{6}$/, "Enter the guest's 6-digit PIN."),
  fullName: z.string().trim().min(2).max(160),
});

export const checkInConfirmSchema = z.object({
  verificationToken: z.string().min(20),
});

export const credentialRecoverSchema = z.object({
  email: emailSchema,
  guestReference: z.string().trim().min(4).max(20),
});

export const staffInviteSchema = z.object({
  email: emailSchema,
  name: z.string().trim().max(160).optional().default(""),
  role: z.enum(STAFF_ROLES),
});

export const staffUpdateSchema = z.object({
  role: z.enum(STAFF_ROLES).optional(),
  status: z.enum(["active", "revoked"]).optional(),
});

export const bulkInvitationSchema = z.object({
  campaignName: z.string().trim().min(2).max(160),
  invitationCategory: z.enum(INVITATION_CATEGORIES).default("General"),
  message: z.string().max(2000).optional().default(""),
  invites: z
    .array(
      z.object({
        fullName: z.string().trim().min(2).max(160),
        email: z.union([emailSchema, z.literal("")]).optional().default(""),
        phone: z.string().trim().max(40).optional().default(""),
      }),
    )
    .min(1, "Add at least one recipient.")
    .max(500),
});
