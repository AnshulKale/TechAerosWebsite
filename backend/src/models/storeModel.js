import mongoose from 'mongoose';
import slugify from 'slugify';

const storeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, default: '' },
  bannerUrl: { type: String, default: '' },
  avatarUrl: { type: String, default: '' },
  paypalEmail: {
    type: String,
    // required: true, // Make this required when creators set up their store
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