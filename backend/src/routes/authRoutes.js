import express from 'express';
import { registerUser, loginUser, logoutUser, getUserProfile, refreshAccessToken, generateTwoFactorSecret, verifyTwoFactorToken, validateTwoFactorToken, forgotPassword, resetPassword, changePassword} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js'; // <-- ADD THIS LINE

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
router.get('/profile', protect, getUserProfile); // <-- ADD THIS LINE
router.post('/2fa/generate', protect, generateTwoFactorSecret);
router.post('/2fa/verify', protect, verifyTwoFactorToken);
router.post('/2fa/validate', validateTwoFactorToken); // This is public, used during the login flow
router.post('/forgot-password', forgotPassword);
router.patch('/reset-password/:token', resetPassword); // Using PATCH is conventional for updates
router.patch('/change-password', protect, changePassword);

export default router;
