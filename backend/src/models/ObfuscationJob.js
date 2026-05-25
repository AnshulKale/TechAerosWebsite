import mongoose from 'mongoose';

// Records each obfuscation run. Stores the R2 key so users can re-download.
// Files are expired after 30 days (R2 lifecycle rule + fileExpiresAt field).
const obfuscationJobSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  originalFilename: { type: String, required: true },
  tier: { type: String, enum: ['tier1', 'tier2'], required: true },
  // R2 object key — null once the file expires
  r2Key: { type: String, default: null },
  // 30 days from creation — after this the R2 file is gone
  fileExpiresAt: { type: Date, required: true },
  status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
}, { timestamps: true });

// Index for fast per-user history queries
obfuscationJobSchema.index({ user: 1, createdAt: -1 });

const ObfuscationJob = mongoose.model('ObfuscationJob', obfuscationJobSchema);
export default ObfuscationJob;
