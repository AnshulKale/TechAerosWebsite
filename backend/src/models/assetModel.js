import mongoose from 'mongoose';
import { nanoid } from 'nanoid';

const assetSchema = new mongoose.Schema({
  publicId: {
    type: String,
    required: true,
    unique: true,
    default: () => nanoid(12), // Generates a short, random, URL-friendly ID
  },
  internalPath: {
    type: String,
    required: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assetType: {
    type: String,
    required: true,
    enum: ['avatar', 'storeBanner', 'productThumbnail', 'categoryThumbnail', 'advertisement'],
  },
  contentType: {
    type: String,
    required: true,
  }
}, { timestamps: true });

const Asset = mongoose.model('Asset', assetSchema);
export default Asset;