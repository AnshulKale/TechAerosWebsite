import express from 'express';
const router = express.Router();
import { getLicenses, verifyAssetLicense } from '../controllers/licenseController.js';

router.get('/', getLicenses);

// Roblox server scripts call this to verify a developer's purchase.
// Key-gated — requires X-License-Key header (ROBLOX_LICENSE_KEY env var).
router.get('/verify', verifyAssetLicense);

export default router;