import { Schema, model, models, type Model, type Types } from "mongoose";
import type { CampaignStatus } from "@/lib/constants";

export interface IInvitationCampaign {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  ownerId: Types.ObjectId;
  campaignName: string;
  tokenHash: string;
  tokenEncrypted?: string | null;
  kind: "shared" | "individual";
  invitationCategory: string;
  totalAllocations: number;
  usedAllocations: number;
  acceptedCount: number;
  declinedCount: number;
  pendingCount: number;
  plusOnesAllowed: number;
  expiresAt?: Date | null;
  status: CampaignStatus;
  message?: string;
  recipient?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<IInvitationCampaign>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    campaignName: { type: String, required: true, trim: true, maxlength: 160 },
    tokenHash: { type: String, required: true },
    tokenEncrypted: { type: String, default: null, select: false },
    kind: {
      type: String,
      enum: ["shared", "individual"],
      default: "shared",
    },
    invitationCategory: { type: String, default: "General", maxlength: 60 },
    totalAllocations: { type: Number, required: true, min: 1 },
    usedAllocations: { type: Number, default: 0, min: 0 },
    acceptedCount: { type: Number, default: 0, min: 0 },
    declinedCount: { type: Number, default: 0, min: 0 },
    pendingCount: { type: Number, default: 0, min: 0 },
    plusOnesAllowed: { type: Number, default: 1, min: 0 },
    expiresAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["active", "exhausted", "expired", "revoked"],
      default: "active",
      index: true,
    },
    message: { type: String, default: "", maxlength: 2000 },
    recipient: {
      name: { type: String, default: "", maxlength: 160 },
      email: { type: String, default: "", lowercase: true, trim: true },
      phone: { type: String, default: "", maxlength: 40 },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.tokenHash;
        delete ret.tokenEncrypted;
        return ret;
      },
    },
  },
);

campaignSchema.index({ tokenHash: 1 }, { unique: true });
campaignSchema.index({ eventId: 1, status: 1 });
campaignSchema.index({ eventId: 1, createdAt: -1 });
campaignSchema.index({ ownerId: 1, createdAt: -1 });

export const InvitationCampaign: Model<IInvitationCampaign> =
  (models.InvitationCampaign as Model<IInvitationCampaign>) ||
  model<IInvitationCampaign>("InvitationCampaign", campaignSchema);
