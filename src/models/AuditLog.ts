import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IAuditLog {
  _id: Types.ObjectId;
  eventId?: Types.ObjectId | null;
  actorId?: Types.ObjectId | null;
  actorType: "user" | "guest" | "system";
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  ipHash?: string;
  timestamp: Date;
}

const auditSchema = new Schema<IAuditLog>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      default: null,
      index: true,
    },
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorType: {
      type: String,
      enum: ["user", "guest", "system"],
      default: "user",
    },
    action: { type: String, required: true, maxlength: 120 },
    targetType: { type: String, required: true, maxlength: 80 },
    targetId: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ipHash: { type: String, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

auditSchema.index({ eventId: 1, timestamp: -1 });
auditSchema.index({ actorId: 1, timestamp: -1 });

export const AuditLog: Model<IAuditLog> =
  (models.AuditLog as Model<IAuditLog>) ||
  model<IAuditLog>("AuditLog", auditSchema);
