import express from 'express';
import { generateOnboardingLink, finalizeOnboarding } from '../controllers/paypalController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/connect-account-link', protect, generateOnboardingLink);
router.post('/finalize-onboarding', protect, finalizeOnboarding);

export default router;