import { Schema, model, models, type Model, type Types } from "mongoose";
import type { EventStatus } from "@/lib/constants";
import type { FormField, MediaAsset } from "./types";

export interface IEvent {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  category: string;
  coverImage?: MediaAsset | null;
  logo?: MediaAsset | null;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  venue: {
    name: string;
    address: string;
    instructions?: string;
  };
  capacity: {
    maxGuests: number;
    maxPlusOnes: number;
    registrationAllocation: number;
    invitationAllocation: number;
  };
  visibility: "public" | "private" | "unlisted";
  status: EventStatus;
  archivedAt?: Date | null;
  registrationSettings: {
    publicEnabled: boolean;
    privateEnabled: boolean;
    approvalMode: "auto" | "manual";
    deadline?: Date | null;
    waitlistEnabled: boolean;
    maxRegistrations: number;
    plusOnesAllowed: number;
    customFormFields: FormField[];
  };
  checkInSettings: {
    enabled: boolean;
    opensAt?: Date | null;
    closesAt?: Date | null;
  };
  branding: {
    accentColor: string;
    tagline?: string;
  };
  counters: {
    publicRegistrations: number;
    attendees: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<MediaAsset>(
  {
    secureUrl: { type: String, required: true },
    publicId: { type: String },
    resourceType: { type: String },
  },
  { _id: false },
);

const formFieldSchema = new Schema<FormField>(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "text",
        "email",
        "phone",
        "number",
        "select",
        "radio",
        "checkbox",
        "textarea",
      ],
      required: true,
    },
    label: { type: String, required: true, trim: true, maxlength: 160 },
    placeholder: { type: String, maxlength: 200 },
    helpText: { type: String, maxlength: 300 },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const eventSchema = new Schema<IEvent>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: "", maxlength: 5000 },
    category: { type: String, default: "Other", maxlength: 60 },
    coverImage: { type: mediaSchema, default: null },
    logo: { type: mediaSchema, default: null },
    date: {
      type: String,
      required: true,
      validate: {
        validator: (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value),
        message: "Invalid event date",
      },
    },
    startTime: { type: String, default: "18:00" },
    endTime: { type: String, default: "22:00" },
    timezone: { type: String, default: "Africa/Lagos" },
    venue: {
      name: { type: String, default: "", maxlength: 200 },
      address: { type: String, default: "", maxlength: 500 },
      instructions: { type: String, default: "", maxlength: 1000 },
    },
    capacity: {
      maxGuests: { type: Number, default: 100, min: 1 },
      maxPlusOnes: { type: Number, default: 2, min: 0 },
      registrationAllocation: { type: Number, default: 0, min: 0 },
      invitationAllocation: { type: Number, default: 100, min: 0 },
    },
    visibility: {
      type: String,
      enum: ["public", "private", "unlisted"],
      default: "unlisted",
    },
    status: {
      type: String,
      enum: ["draft", "published", "private", "completed", "cancelled"],
      default: "draft",
    },
    archivedAt: { type: Date, default: null },
    registrationSettings: {
      publicEnabled: { type: Boolean, default: false },
      privateEnabled: { type: Boolean, default: true },
      approvalMode: { type: String, enum: ["auto", "manual"], default: "auto" },
      deadline: { type: Date, default: null },
      waitlistEnabled: { type: Boolean, default: false },
      maxRegistrations: { type: Number, default: 0, min: 0 },
      plusOnesAllowed: { type: Number, default: 1, min: 0 },
      customFormFields: { type: [formFieldSchema], default: [] },
    },
    checkInSettings: {
      enabled: { type: Boolean, default: true },
      opensAt: { type: Date, default: null },
      closesAt: { type: Date, default: null },
    },
    branding: {
      accentColor: { type: String, default: "#12533F" },
      tagline: { type: String, default: "", maxlength: 200 },
    },
    counters: {
      publicRegistrations: { type: Number, default: 0 },
      attendees: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

eventSchema.index({ slug: 1 }, { unique: true });
eventSchema.index({ ownerId: 1, createdAt: -1 });
eventSchema.index({ ownerId: 1, status: 1 });
eventSchema.index({ date: 1 });

export const Event: Model<IEvent> =
  (models.Event as Model<IEvent>) || model<IEvent>("Event", eventSchema);
