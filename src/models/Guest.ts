import { Schema, model, models, type Model, type Types } from "mongoose";
import type {
  ApprovalStatus,
  GuestInvitationType,
  RsvpStatus,
} from "@/lib/constants";

export interface IGuest {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  ownerId: Types.ObjectId;
  campaignId?: Types.ObjectId | null;
  fullName: string;
  email: string;
  phone: string;
  customResponses: Record<string, unknown>;
  invitationType: GuestInvitationType;
  invitationCategory: string;
  rsvpStatus: RsvpStatus;
  approvalStatus: ApprovalStatus;
  guestReference: string;
  pinHash?: string | null;
  credentialStatus: "pending" | "active" | "revoked";
  credentialIssuedAt?: Date | null;
  credentialExpiresAt?: Date | null;
  credentialVersion: number;
  checkInStatus: "not_checked_in" | "checked_in";
  checkedInAt?: Date | null;
  attendeeType: "primary" | "plus_one";
  plusOneOf?: Types.ObjectId | null;
  pinFailedAttempts: number;
  pinLockedUntil?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const guestSchema = new Schema<IGuest>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "InvitationCampaign",
      default: null,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
      maxlength: 200,
    },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    customResponses: { type: Schema.Types.Mixed, default: {} },
    invitationType: {
      type: String,
      enum: ["public", "private_shared", "individual"],
      required: true,
    },
    invitationCategory: { type: String, default: "General", maxlength: 60 },
    rsvpStatus: {
      type: String,
      enum: ["pending", "accepted", "declined", "revoked"],
      default: "pending",
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "not_required"],
      default: "pending",
    },
    guestReference: { type: String, required: true },
    pinHash: { type: String, default: null, select: false },
    credentialStatus: {
      type: String,
      enum: ["pending", "active", "revoked"],
      default: "pending",
    },
    credentialIssuedAt: { type: Date, default: null },
    credentialExpiresAt: { type: Date, default: null },
    credentialVersion: { type: Number, default: 0 },
    checkInStatus: {
      type: String,
      enum: ["not_checked_in", "checked_in"],
      default: "not_checked_in",
      index: true,
    },
    checkedInAt: { type: Date, default: null },
    attendeeType: {
      type: String,
      enum: ["primary", "plus_one"],
      default: "primary",
    },
    plusOneOf: {
      type: Schema.Types.ObjectId,
      ref: "Guest",
      default: null,
    },
    pinFailedAttempts: { type: Number, default: 0 },
    pinLockedUntil: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.pinHash;
        return ret;
      },
    },
  },
);

guestSchema.index({ guestReference: 1 }, { unique: true });
guestSchema.index({ eventId: 1, createdAt: -1 });
guestSchema.index({ eventId: 1, rsvpStatus: 1 });
guestSchema.index({ eventId: 1, approvalStatus: 1 });
guestSchema.index({ eventId: 1, campaignId: 1 });
guestSchema.index({ eventId: 1, checkInStatus: 1 });
guestSchema.index({ ownerId: 1, createdAt: -1 });
guestSchema.index({ email: 1, eventId: 1 });

export const Guest: Model<IGuest> =
  (models.Guest as Model<IGuest>) || model<IGuest>("Guest", guestSchema);
