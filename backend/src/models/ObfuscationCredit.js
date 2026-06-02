import mongoose from 'mongoose';

// Tracks how many obfuscation credits a user has per tier.
// One document per user — credits are incremented on purchase and decremented on use.
const obfuscationCreditSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  tier1: { type: Number, default: 0, min: 0 },
  tier2: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

const ObfuscationCredit = mongoose.model('ObfuscationCredit', obfuscationCreditSchema);
export default ObfuscationCredit;
