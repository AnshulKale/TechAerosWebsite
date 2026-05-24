import express from 'express';
import { startVerification, confirmVerification, regenerateCode, unlinkRoblox } from '../controllers/robloxController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware, protect);

router.post('/start',      startVerification);
router.post('/confirm',    confirmVerification);
router.post('/regenerate', regenerateCode);
router.delete('/unlink',   unlinkRoblox);

export default router;
