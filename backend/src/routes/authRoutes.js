import express from 'express';
import { registerUser, loginUser, logoutUser, getUserProfile, refreshAccessToken } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js'; // <-- ADD THIS LINE

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh', refreshAccessToken);
router.get('/profile', protect, getUserProfile); // <-- ADD THIS LINE


export default router;