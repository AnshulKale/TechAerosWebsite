import express from 'express';
import { getMe, searchUsers } from '../controllers/userController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/me', authMiddleware, protect, getMe);
router.get('/search', authMiddleware, protect, searchUsers);

export default router;
