import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../../models/userModel.js';
import { validatePassword } from './sessionController.js';
import { sendPasswordResetEmail } from '../../utils/emailUtils.js';

/** 1. Forgot Password -
 * !Route: POST /api/auth/forgot-password
 * Generates a password reset token and expiration time, saves them to the user's document, and sends an email with the reset link. 
 * The reset link contains the raw token, while only the hashed version is stored in the database for security. If any step fails after saving 
 * the token (e.g. email sending), it cleans up the token fields to prevent dangling reset tokens. 
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  let user;
  try {
    user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(200).json({ status: 'success', message: 'If a user with that email exists, a token has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    // Awaited so the send completes before responding — this ensures the email
    // attempt finishes on hosted environments (Render) where floating promises
    // may not complete after the response is sent. sendPasswordResetEmail
    // swallows its own errors so a Gmail failure won't break this endpoint.
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl: resetURL });

    res.status(200).json({ status: 'success', message: 'Token sent to email!' });
  } catch (err) {
    // If anything failed after writing the token to the DB, clean it up.
    // A dangling reset token with no corresponding email is a security loose end.

    if (user) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }
    res.status(500).json({ message: 'There was an error. Try again later.' });
  }
});


/** 2. Reset Password -
 * !Route: POST /api/auth/reset-password/:token
 * Validates the reset token and updates the user's password.
 */
export const resetPassword = asyncHandler(async (req, res) => {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    // Hash the incoming token to match against the stored hash. We never store raw tokens — only their SHA-256 hashes — so the DB can't be
    // used to extract a usable reset link even if compromised. $gt: Date.now() ensures the token hasn't expired (1 hour window).
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });
    if (!user) {
      return res.status(400).json({ message: 'Token is invalid or has expired' });
    }
    const pwError = validatePassword(req.body.password);
    if (pwError) return res.status(400).json({ message: pwError });

    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    res.status(200).json({ status: 'success', message: 'Password reset successfully.' });
});


/** 3. Change Password (Authenticated) -
 * !Route: POST /api/auth/change-password
 * Allows authenticated users to change their password.
 */
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const pwError = validatePassword(newPassword);
    if (pwError) return res.status(400).json({ message: pwError });

    const user = await User.findById(req.user._id);
    if (user && (await user.matchPassword(currentPassword))) {
      user.password = newPassword;
      await user.save();
      res.json({ message: 'Password updated successfully' });
    }
    else {
      res.status(401).json({ message: 'Invalid current password' });
    }
});