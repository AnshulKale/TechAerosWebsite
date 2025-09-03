import express from 'express';
import { generateOnboardingLink, finalizeOnboarding } from '../controllers/paypalController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/connect-account-link', authMiddleware, protect, generateOnboardingLink);
router.post('/finalize-onboarding', authMiddleware, protect, finalizeOnboarding);

export default router;