import express from 'express';
import { registerUser, loginUser, logoutUser, getUserProfile, refreshAccessToken, generateTwoFactorSecret, verifyTwoFactorToken, validateTwoFactorToken, forgotPassword, resetPassword, changePassword, updateProfile, getPublicUserProfile, disconnectPayPal  } from '../controllers/authController.js';

import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
// The authMiddleware runs globally, but 'protect' ensures a user is attached for this route
router.get('/profile/:username', getPublicUserProfile);
router.get('/profile', authMiddleware, protect, getUserProfile);
router.post('/2fa/generate', authMiddleware, protect, generateTwoFactorSecret);
router.post('/2fa/verify', authMiddleware, protect, verifyTwoFactorToken);
router.post('/2fa/validate', validateTwoFactorToken);
router.post('/forgot-password', forgotPassword);
router.patch('/reset-password/:token', resetPassword);
router.patch('/change-password', authMiddleware, protect, changePassword);
router.delete('/paypal', authMiddleware, protect, disconnectPayPal);
router.put('/profile', authMiddleware, protect, updateProfile);

export default router;