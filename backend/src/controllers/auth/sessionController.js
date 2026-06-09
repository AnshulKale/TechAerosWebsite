import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import asyncHandler from 'express-async-handler';
import User from '../../models/userModel.js';
import Role from '../../models/roleModel.js';
import validator from 'validator';
import { generateAccessToken, generateRefreshToken, setTokenCookies } from '../../utils/authUtils.js';
import { sendEmailVerificationOtp } from '../../utils/emailUtils.js';

// Generates a 6-digit numeric OTP, hashes it, returns both.
const generateOtp = async () => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hash = await bcrypt.hash(otp, 10);
  return { otp, hash };
};

/** 1 . Register User -
  * !Route: POST /api/auth/register 
  * Creates a new user account into the database
  * Calls the generateAccessToken and generateRefreshToken functions to create JWTs, then uses setTokenCookies to 
  * send them as httpOnly cookies in the response. Finally, it sends back the user's basic info. 
*/
// Shared password strength validator — called from register and change-password
export const validatePassword = (password) => {
  if (!password || password.length < 8)
    return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password))
    return 'Password must contain at least one uppercase letter.';
  if (!/[0-9]/.test(password))
    return 'Password must contain at least one number.';
  if (!/[^A-Za-z0-9]/.test(password))
    return 'Password must contain at least one special character.';
  return null; // valid
};

export const registerUser = asyncHandler(async (req,res) => {
  const {name, username, email, password} = req.body;

  const pwError = validatePassword(password);
  if (pwError) return res.status(400).json({ message: pwError });

  const userExists = await User.findOne({email: email.toLowerCase()});
  if(userExists){
    return res.status(400).json({message: 'A user with that email already exists.'});
  }
  const usernameExists = await User.findOne({username});
  if(usernameExists){
    return res.status(400).json({message: 'A user with that username already exists.'});
  }

  // Look for 'member' (post-migration) first, fall back to legacy 'user' role name.
  const defaultRole = await Role.findOne({ name: 'member' })
    ?? await Role.findOne({ name: 'user' });
  if (!defaultRole) {
    return res.status(500).json({ message: 'Default member role not found. Please run the role migration in the admin panel.' });
  }

  const { otp, hash: otpHash } = await generateOtp();
  const otpExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await User.create({
    name, username, email, password,
    roles: [defaultRole._id],
    emailVerified: false,
    emailVerificationOtp: otpHash,
    emailVerificationOtpExpires: otpExpires,
  });

  // Fire-and-forget — don't block the response on email delivery.
  sendEmailVerificationOtp({ to: email, name, otp });

  // Don't issue tokens yet — the user must verify their email first.
  res.status(200).json({ otpRequired: true });
});

/** 1b. Verify Email OTP -
 * !Route: POST /api/auth/verify-email
 * Accepts { email, otp }. Validates the OTP, marks the account verified,
 * then issues tokens so the user is immediately logged in.
 */
export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and verification code are required.' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).populate('roles');
  if (!user) {
    return res.status(404).json({ message: 'Account not found.' });
  }

  if (user.emailVerified) {
    // Already verified — just issue tokens (handles double-submit edge case).
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    setTokenCookies(res, { accessToken, refreshToken });
    return res.status(200).json({ _id: user._id, name: user.name, username: user.username, email: user.email, roles: user.roles });
  }

  if (!user.emailVerificationOtp || !user.emailVerificationOtpExpires) {
    return res.status(400).json({ message: 'No verification code on file. Please register again.' });
  }

  if (user.emailVerificationOtpExpires < new Date()) {
    return res.status(400).json({ message: 'Verification code has expired. Please register again.' });
  }

  const isMatch = await bcrypt.compare(otp.trim(), user.emailVerificationOtp);
  if (!isMatch) {
    return res.status(400).json({ message: 'Incorrect verification code. Please try again.' });
  }

  // Mark verified and clear the OTP fields.
  user.emailVerified = true;
  user.emailVerificationOtp = undefined;
  user.emailVerificationOtpExpires = undefined;
  await user.save();

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  setTokenCookies(res, { accessToken, refreshToken });
  res.status(200).json({ _id: user._id, name: user.name, username: user.username, email: user.email, roles: user.roles });
});

/** 2 . Login User -
 * !Route: POST /api/auth/login
 * Authenticates a user with email and password. If 2FA is enabled, it prompts for the 2FA token instead of logging in directly.
 * If 2FA is not enabled, it generates JWTs and sets them as cookies just like in registerUser, then sends back user info.
*/
export const loginUser = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier) {
    return res.status(400).json({ message: 'Email or username is required.' });
  }

  // Decide whether the identifier looks like an email or a username
  const isEmail = validator.isEmail(identifier);
  const user = await (isEmail
    ? User.findOne({ email: identifier.toLowerCase() }).select('+password')
    : User.findOne({ username: identifier.toLowerCase() }).select('+password')
  ).populate('role').populate('roles');

  if(user && (await user.matchPassword(password))) {
    // Block login if email hasn't been verified yet — resend a fresh OTP.
    if (!user.emailVerified) {
      const { otp, hash: otpHash } = await generateOtp();
      user.emailVerificationOtp = otpHash;
      user.emailVerificationOtpExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
      sendEmailVerificationOtp({ to: user.email, name: user.name, otp });
      return res.status(200).json({ emailVerificationRequired: true, email: user.email });
    }

    if(user.twoFactor && user.twoFactor.isVerified === true){
      res.status(200).json({
        message: 'Please enter your 2FA token.',
        twoFactorRequired: true,
        userId: user._id,
      });
    } else {
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, {accessToken, refreshToken});
      res.status(200).json({
        _id: user._id,
        name: user.name,
        username: user.username,
        role: user.role,
        roles: user.roles,
      });
    }
  } else {
    res.status(401).json({ message: 'Invalid credentials. Check your email/username and password.' });
  }
});

/** 3 . Logout User -
 * !Route: POST /api/auth/logout
 * Clears auth cookies by calling res.clearCookie() with the exact same options
 * used when setting them. The browser matches cookies by path + domain + secure +
 * sameSite — if any of these differ, the cookie won't be deleted.
 *
 * NOTE: Do NOT pass empty strings to setTokenCookies — '' is falsy in JS,
 * so the if(accessToken) guards inside setTokenCookies silently skip both cookies.
*/
export const logoutUser = asyncHandler(async (req, res) => {
  const cookieDomain = process.env.COOKIE_DOMAIN || undefined;
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: process.env.NODE_ENV === 'development' ? 'lax' : 'none',
    ...(cookieDomain && { domain: cookieDomain }),
  };
  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
  res.status(200).json({ message: 'Logged out successfully.' });
});

/** 4. Refresh Access Token - 
 * !Route: POST /api/auth/refresh-token
 * Manually refreshes the access token using the refresh token cookie.
 * In practice this is rarely needed — authMiddleware silently handles
 * token refresh on every request. This route exists as an explicit fallback.
*/
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if(!refreshToken)
  {
    return res.status(401).json({message: 'Not authorized, User not found'});
  }
  
  // jwt.verify throws if the token is expired or tampered with.
  // If this line runs without throwing, the token is valid.
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

  const user = await User.findById(decoded.userId);
  if(!user)
  {
    return res.status(401).json({message: 'Not authorized, User not found'});
  }

  const newAccessToken = generateAccessToken(user._id);
  setTokenCookies(res, { accessToken: newAccessToken });

  res.status(200).json({ message: 'Token refreshed successfully' });
});