import mongoose from 'mongoose';
import slugify from 'slugify';

const storeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, default: '' },
  bannerUrl: { type: String, default: '' },
  avatarUrl: { type: String, default: '' },
  status: { type: String, enum: ['draft', 'active'], default: 'draft' },
  paypalEmail: {
    type: String,
  },
  // Store page builder
  tier: {
    type: String,
    enum: ['free', 'pro', 'elite'],
    default: 'free',
  },
  // When the paid tier lapses. null = no expiry (free tier, or admin grant
  // with no end date). Enforced lazily via utils/tierUtils.effectiveTier.
  tierExpiresAt: {
    type: Date,
    default: null,
  },
  pageDraftJson: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  pagePublishedJson: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
}, { timestamps: true });

storeSchema.pre('validate', function(next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

const Store = mongoose.model('Store', storeSchema);
export default Store;