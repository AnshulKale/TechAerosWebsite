import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, default: 0 },
  isPublished: { type: Boolean, default: false },
  tags: [String],
  license: { type: String, default: 'Standard' },
  
  // File & Image URLs from R2
  images: [String], 
  thumbnailUrl: { type: String, default: '' }, // Path to the small thumbnail image
  productFiles: [{
    fileName: String,
    filePath: String, // R2 Key
    fileSize: Number,
    version: { type: String, default: '1.0' } 
  }],

  // Relational Links
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  
  subCategory: { // This is for the child category
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: false // Optional, as not all main categories might have sub-categories
  },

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
  // Dynamic Technical Details 
  attributes: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },

  status: {
    type: String,
    enum: ['Published', 'Under Review', 'Unpublished'],
    default: 'Published'
  },

  stats: {
    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },
    sales: { type: Number, default: 0 },
  },

  viewCount: {
    type: Number,
    default: 0,
  },

}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);
export default Product;