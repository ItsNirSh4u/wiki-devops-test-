import mongoose, { Document, Schema } from 'mongoose';

export interface IWikiPage extends Document {
  title: string;
  slug: string;
  content: string;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const wikiPageSchema = new Schema({
  title: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true },
  content: { type: String, default: '' },
  published: { type: Boolean, default: false },
}, { timestamps: true });

wikiPageSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
  next();
});

export const WikiPage = mongoose.model<IWikiPage>('WikiPage', wikiPageSchema);
