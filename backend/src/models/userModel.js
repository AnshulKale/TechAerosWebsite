import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  username: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true,
    match: /^[a-zA-Z0-9_]+$/ 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true 
  },
  password: {
    type: String,
    required: true,
    select: false, // never returned in queries unless explicitly asked for with .select('+password')
  },
  // Legacy single-role field — kept for backward compat during migration.
  // After running POST /api/admin/migrate-roles this becomes unused.
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
  },
  // Multi-role array — the authoritative source after migration.
  roles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
  }],
  avatar: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Asset' 
  },
  bio: { 
    type: String, 
    default: '',
    maxLength: 500
  },
  socialLinks: {
    type: Map,
    of: String,
    default: {}
  },
  stores: [
    { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Store' 
    }
  ],
  roblox: {
    // Permanent numeric ID from Roblox (doesn't change even if username changes)
    robloxId: String,
    // Confirmed username (set only after verification succeeds)
    username: String,
    // Username of the account currently being verified (cleared after success)
    pendingUsername: String,
    // Cached headshot from Roblox thumbnail API
    avatarUrl: String,
    // Pending code the user must paste into their Roblox bio
    verificationCode: String,
    // Code expires after 24 hours to prevent stale pending states
    verificationCodeExpires: Date,
    isVerified: { type: Boolean, default: false },
    verifiedAt: Date,
  },
  twoFactor: {
    secret: String,
    tempSecret: String,
    isVerified: { type: Boolean, default: false }
  },
  // Email verification — OTP sent on register; cleared once verified.
  emailVerified: { type: Boolean, default: false },
  emailVerificationOtp: String,       // bcrypt-hashed 6-digit code
  emailVerificationOtpExpires: Date,  // 15-minute window

  passwordResetToken: {
    type : String
  },
  passwordResetExpires: {
    type: Date
  },
  paypalMerchantId: {
    type: String,
  },
  paypalEmail: {
    type: String,
  },
  strikes: { 
    type: Number, 
    default: 0 
  },
  isSuspendedUntil: { 
    type: Date, 
    default: null 
  },
}, { timestamps: true });


/** 1. Pre-save Hook
 * * Password hashing middleware pre-save hook. This runs before saving a user document.
 */
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/** 2. Password Comparison Method
 * * Password comparison method for user documents.
 * @param {string} enteredPassword - The password entered by the user.
 * @returns {Promise<boolean>} - A promise resolving to a boolean indicating if the passwords match.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false; // OAuth-only accounts have no password hash
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;