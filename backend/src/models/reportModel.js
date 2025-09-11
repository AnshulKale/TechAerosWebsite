import mongoose from 'mongoose';

/**
 * @purpose Defines the database schema for a single report document.
 */

const messageSchema = new mongoose.Schema({
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    isModeratorMessage: { type: Boolean, default: false }
}, { timestamps: true });

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reportedProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  reportedSeller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: {
    type: String,
    required: true,
    enum: ['Misleading Information', 'Fraudulent Product', 'Copyright Infringement', 'Contains Malware/Virus', 'Spam or Unwanted Content', 'Other'],
  },
  description: { type: String, required: true, trim: true },
  status: {
    type: String,
    required: true,
    enum: ['Open', 'In Review', 'Resolved', 'Escalated'],
    default: 'Open',
  },
  outcome: {
    type: String,
    enum: ['No Violation Found', 'Warning Issued', 'Product Removed', 'Strike Issued', 'Store Suspended', 'User Banned'],
  },
  moderatorNotes: { type: String, trim: true },

  communicationThread: { 
    type: [messageSchema],
    default: [] 
  },
}, { timestamps: true });

const Report = mongoose.model('Report', reportSchema);
export default Report;

