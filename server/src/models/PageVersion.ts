import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IPageVersion extends Document {
  pageId: Types.ObjectId;
  version: number;
  title: string;
  content: string;
  updatedBy: Types.ObjectId;
  createdAt: Date;
}

const pageVersionSchema = new Schema({
  pageId: { type: Schema.Types.ObjectId, ref: 'WikiPage', required: true, index: true },
  version: { type: Number, required: true },
  title: { type: String, required: true },
  content: { type: String, default: '' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

pageVersionSchema.index({ pageId: 1, version: -1 });

export const PageVersion = mongoose.model<IPageVersion>('PageVersion', pageVersionSchema);
