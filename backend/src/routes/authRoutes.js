// routes/authRoutes.js
import express from 'express';
import { registerUser, loginUser, logoutUser, getUserProfile, refreshAccessToken } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
router.get('/profile', protect, getUserProfile);

export default router;
