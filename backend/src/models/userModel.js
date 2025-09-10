import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  username: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true,
    // Add a regex to ensure it's a valid username (no spaces, etc.)
    match: /^[a-zA-Z0-9_]+$/ 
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
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  avatar: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Asset' 
  },
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: true,
  },
  stores: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Store' }],
  roblox: {
    username: String,
    verificationCode: String,
    isVerified: { type: Boolean, default: false }
  },
  twoFactor: {
    secret: String, // We'll store the user's unique 2FA secret here
    tempSecret: String, // A temporary secret used only during the setup process
    isVerified: { type: Boolean, default: false }
  },
  paypalMerchantId: {
    type: String,
  },
  paypalEmail: {
    type: String,
  },

  strikes: { type: Number, default: 0 },
  isSuspendedUntil: { type: Date, default: null },


  passwordResetToken: String,
  passwordResetExpires: Date,
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;