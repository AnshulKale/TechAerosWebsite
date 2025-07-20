// routes/authRoutes.js
import express from 'express';
import { registerUser, loginUser, logoutUser, getUserProfile, refreshAccessToken, generateTwoFactorSecret, verifyTwoFactorToken, validateTwoFactorToken, forgotPassword, resetPassword} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
router.get('/profile', protect, getUserProfile);
router.post('/2fa/generate', protect, generateTwoFactorSecret);
router.post('/2fa/verify', protect, verifyTwoFactorToken);
router.post('/2fa/validate', validateTwoFactorToken);
router.post('/forgot-password', forgotPassword);
router.patch('/reset-password/:token', resetPassword);


export default router;
