import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  sortOrder: { type: Number, default: 0 }, // controls display order — lower = first
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
  },
  // The ref must match the model name you used here: mongoose.model('AttributeField', ...)
  applicableAttributes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AttributeField' // <-- This must be correct
  }],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, { timestamps: true });

const Category = mongoose.model('Category', categorySchema);
export default Category;