import express from 'express';
import { searchUsers } from '../controllers/userController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Only authenticated users can search — prevents scraping usernames anonymously
router.get('/search', authMiddleware, protect, searchUsers);

export default router;
