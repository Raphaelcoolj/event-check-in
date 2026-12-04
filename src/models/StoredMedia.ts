import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IStoredMedia {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  mimeType: string;
  size: number;
  originalName?: string;
  data: Buffer;
  createdAt: Date;
  updatedAt: Date;
}

const storedMediaSchema = new Schema<IStoredMedia>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    originalName: { type: String, default: "" },
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: true },
);

storedMediaSchema.index({ ownerId: 1, createdAt: -1 });

export const StoredMedia: Model<IStoredMedia> =
  (models.StoredMedia as Model<IStoredMedia>) ||
  model<IStoredMedia>("StoredMedia", storedMediaSchema);
