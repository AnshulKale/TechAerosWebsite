import asyncHandler from 'express-async-handler';
import qrcode from 'qrcode';
import speakeasy from 'speakeasy';
import { generateAccessToken, generateRefreshToken, setTokenCookies } from '../../utils/authUtils.js';

import User from '../../models/userModel.js';
import Role from '../../models/roleModel.js';

/** 1. Two-Factor Authentication (2FA) Secret Generation -
 * !Route: POST /api/auth/2fa/generate
 * Generates a new 2FA secret for the authenticated user and returns a QR code URL for setup. The secret is stored temporarily in 
 * user.twoFactor.tempSecret until the user verifies it with the token from their authenticator app. After verification, tempSecret is moved 
 * to user.twoFactor.secret and marked as verified. Verification is handled in the verifyTwoFactorToken controller below.
 */
export const generateTwoFactorSecret = asyncHandler(async (req, res) => {
  const secret = speakeasy.generateSecret({name: `TechAeros (${req.user.email})`});
  req.user.twoFactor.tempSecret = secret.base32;
  await req.user.save();

  qrcode.toDataURL(secret.otpauth_url, (err, data_url) => {
    if(err) {
      return res.status(500).json({message: 'Error generating QR code'});
    }
    res.json({
      qrCodeUrl: data_url,
    })
  })
});

/** 2. Two-Factor Authentication (2FA) Token Verification -
 * !Route: POST /api/auth/2fa/verify
 * TOTP works by both sides (server + authenticator app) calculating the same code from the shared secret + current time. 
 * If they match, setup is confirmed working. Promote tempSecret to the permanent secret and activate 2FA.
 */
export const verifyTwoFactorToken = asyncHandler(async (req, res) => {
  const { token } = req.body;
  const { user } = req;

  const verified = speakeasy.totp.verify({
    secret: user.twoFactor.tempSecret,
    encoding: 'base32',
    token,
  });
  
  if (verified) {
    user.twoFactor.secret = user.twoFactor.tempSecret;
    user.twoFactor.tempSecret = undefined;
    user.twoFactor.isVerified = true;
    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      roles: updatedUser.roles,
      twoFactor: updatedUser.twoFactor,
    });
  } else {
    res.status(400).json({ message: 'Invalid 2FA token' });
  }
});

/** 3. Two-Factor Authentication (2FA) Token Validation During Login -
 * !Route: POST /api/auth/2fa/validate
 * Called during login when 2FA is enabled — the user gets here after entering
 * their password, at which point loginUser returned { twoFactorRequired: true, userId }.
 * This route completes login by verifying the TOTP code and issuing auth cookies.
 */
export const validateTwoFactorToken = asyncHandler(async (req, res) => {
  const { token, userId } = req.body;

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  } 

  const verified = speakeasy.totp.verify({
    secret: user.twoFactor.secret,
    encoding: 'base32',
    token,
  });

  if (verified) {
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    setTokenCookies(res, { accessToken, refreshToken });
    const fullUser = await User.findById(user._id).populate('role').populate('roles');
    res.status(200).json({
      _id: fullUser._id,
      name: fullUser.name,
      email: fullUser.email,
      role: fullUser.role,
      roles: fullUser.roles,
    });
  } else {
    res.status(400).json({ message: 'Invalid 2FA token' });
  }
});