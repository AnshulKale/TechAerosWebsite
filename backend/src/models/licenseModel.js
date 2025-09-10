import mongoose from 'mongoose';

const licenseSchema = new mongoose.Schema({
  key: { // e.g., 'CC-BY-4.0'
    type: String,
    required: true,
    unique: true,
  },
  name: { // e.g., 'Attribution 4.0 International'
    type: String,
    required: true,
  },
  url: { // Link to the full license text
    type: String,
    required: true,
  },
  description: { // A short, user-friendly summary
    type: String,
    required: true,
  },
});

const License = mongoose.model('License', licenseSchema);
export default License;