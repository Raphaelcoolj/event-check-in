import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ICheckIn {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  guestId: Types.ObjectId;
  checkInMethod: "guest_self_service" | "staff_assisted";
  checkedInAt: Date;
  staffId?: Types.ObjectId | null;
  deviceMetadata?: {
    userAgentHash?: string;
    source?: string;
  };
  status: "recorded" | "void";
}

const checkInSchema = new Schema<ICheckIn>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    guestId: {
      type: Schema.Types.ObjectId,
      ref: "Guest",
      required: true,
      index: true,
    },
    checkInMethod: {
      type: String,
      enum: ["guest_self_service", "staff_assisted"],
      required: true,
    },
    checkedInAt: { type: Date, default: Date.now },
    staffId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    deviceMetadata: {
      userAgentHash: { type: String },
      source: { type: String },
    },
    status: {
      type: String,
      enum: ["recorded", "void"],
      default: "recorded",
    },
  },
  { timestamps: false },
);

checkInSchema.index({ eventId: 1, guestId: 1 }, { unique: true });
checkInSchema.index({ eventId: 1, checkedInAt: -1 });
checkInSchema.index({ staffId: 1 });

export const CheckIn: Model<ICheckIn> =
  (models.CheckIn as Model<ICheckIn>) || model<ICheckIn>("CheckIn", checkInSchema);
