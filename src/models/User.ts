import { Schema, model, models, type Model, type Types } from "mongoose";
import type { MediaAsset } from "./types";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  profileImage?: MediaAsset | null;
  accountStatus: "active" | "disabled";
  sessionVersion: number;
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

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    profileImage: { type: mediaSchema, default: null },
    accountStatus: {
      type: String,
      enum: ["active", "disabled"],
      default: "active",
      index: true,
    },
    sessionVersion: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

userSchema.index({ email: 1 }, { unique: true });

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", userSchema);
