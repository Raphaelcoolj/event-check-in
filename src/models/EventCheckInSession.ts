import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IEventCheckInSession {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  tokenHash: string;
  status: "active" | "revoked";
  opensAt?: Date | null;
  closesAt?: Date | null;
  revokedAt?: Date | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<IEventCheckInSession>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true },
    status: {
      type: String,
      enum: ["active", "revoked"],
      default: "active",
    },
    opensAt: { type: Date, default: null },
    closesAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.tokenHash;
        return ret;
      },
    },
  },
);

sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index(
  { eventId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" },
    name: "one_active_session_per_event",
  },
);

export const EventCheckInSession: Model<IEventCheckInSession> =
  (models.EventCheckInSession as Model<IEventCheckInSession>) ||
  model<IEventCheckInSession>("EventCheckInSession", sessionSchema);
