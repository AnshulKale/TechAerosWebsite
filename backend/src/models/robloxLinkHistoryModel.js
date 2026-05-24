import mongoose from 'mongoose';

/**
 * Append-only audit log of every Roblox <-> TechAeros account link/unlink event.
 * Used for anti-scam investigation — never delete records from this collection.
 */
const robloxLinkHistorySchema = new mongoose.Schema({
  // Roblox's permanent numeric user ID (as a string)
  robloxId: { type: String, required: true },
  // Roblox username at the time of the event
  robloxUsername: { type: String, required: true },
  // Which TechAeros account performed the action
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // 'linked' when verified, 'unlinked' when user removes the connection
  action: { type: String, enum: ['linked', 'unlinked'], required: true },
}, { timestamps: true });

const RobloxLinkHistory = mongoose.model('RobloxLinkHistory', robloxLinkHistorySchema);
export default RobloxLinkHistory;
