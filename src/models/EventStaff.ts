import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IEventStaff {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  userId?: Types.ObjectId | null;
  email: string;
  name: string;
  role: "manager" | "gate_staff";
  status: "invited" | "active" | "revoked";
  invitedAt: Date;
  acceptedAt?: Date | null;
  invitedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const staffSchema = new Schema<IEventStaff>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
    },
    name: { type: String, default: "", trim: true, maxlength: 160 },
    role: {
      type: String,
      enum: ["manager", "gate_staff"],
      required: true,
    },
    status: {
      type: String,
      enum: ["invited", "active", "revoked"],
      default: "invited",
    },
    invitedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date, default: null },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

staffSchema.index({ eventId: 1, email: 1 }, { unique: true });
staffSchema.index({ userId: 1, status: 1 });
staffSchema.index({ eventId: 1, status: 1 });

export const EventStaff: Model<IEventStaff> =
  (models.EventStaff as Model<IEventStaff>) ||
  model<IEventStaff>("EventStaff", staffSchema);
