import express from 'express';
import { seedAll, seedRoles } from '../controllers/seedController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// All seeding operations should be protected and restricted to admins
router.post('/all', seedAll);
router.post('/roles', seedRoles);

export default router;