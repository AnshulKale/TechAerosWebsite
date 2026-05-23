import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, default: 0 },
 
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true
  },
  license: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'License',
    required: true,
  },

  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  subCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: false
  },
  attributes: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  tags: [
    { type: String }
  ],

  images: [
    { type: String }
  ],
  thumbnailUrl: { type: String, default: '' },

  // YouTube video URLs — shown first in the media gallery on the product page.
  // Stored as full URLs (e.g. https://www.youtube.com/watch?v=abc); the frontend
  // extracts the video ID and renders an embed.
  youtubeUrls: [{ type: String }],

  // Old slugs are kept so that /products/:oldSlug can redirect to the current slug.
  previousSlugs: [{ type: String }],

  status: {
    type: String,
    enum: ['Published', 'Under Review', 'Unpublished'],
    default: 'Unpublished'
  },

  productFiles: [{
    fileName: String,
    filePath: String,  //! R2 Key
    fileSize: Number,
    version: { type: String, default: '1.0' } 
  }],

  stats: {
    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },
    sales: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
  },
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);
export default Product;