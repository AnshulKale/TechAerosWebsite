import express from 'express';
// --- THE FIX: Import the new middleware ---
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';
import { createReport } from '../controllers/reportController.js';
// Note: The admin-specific report controllers were moved to adminReportController.js
// so we only need createReport here.

const router = express.Router();

// Any authenticated user can create a report.
router.route('/')
  .post(authMiddleware, protect, createReport); 

// The routes for managing reports are now in adminRoutes.js,
// so this file is now simpler and only handles report creation by users.

export default router;