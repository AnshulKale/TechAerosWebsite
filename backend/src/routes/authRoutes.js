import express from 'express';

import { generateTwoFactorSecret, verifyTwoFactorToken, validateTwoFactorToken} from '../controllers/auth/twoFactorController.js';
import { registerUser, loginUser, logoutUser, refreshAccessToken, verifyEmail } from '../controllers/auth/sessionController.js';
import { getUserProfile, getAccountSettings, updateProfile, getPublicUserProfile } from '../controllers/auth/profileController.js';
import { forgotPassword, resetPassword, changePassword } from '../controllers/auth/passwordController.js';

import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/verify-email', verifyEmail);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
// The authMiddleware runs globally, but 'protect' ensures a user is attached for this route
router.get('/profile/:username', getPublicUserProfile);
router.get('/profile', authMiddleware, protect, getUserProfile);
router.get('/settings', authMiddleware, protect, getAccountSettings);
router.post('/2fa/generate', authMiddleware, protect, generateTwoFactorSecret);
router.post('/2fa/verify', authMiddleware, protect, verifyTwoFactorToken);
router.post('/2fa/validate', validateTwoFactorToken);
router.post('/forgot-password', forgotPassword);
router.patch('/reset-password/:token', resetPassword);
router.patch('/change-password', authMiddleware, protect, changePassword);
router.put('/profile', authMiddleware, protect, updateProfile);

export default router;