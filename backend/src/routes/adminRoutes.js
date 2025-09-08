import express from 'express';
// import { getUsers, assignRole } from '../controllers/adminController.js';
import { 
    getAllReports, 
    getReportById, 
    addModeratorMessage, 
    performModeratorAction 
} from '../controllers/adminReportController.js';

// --- THE FIX: Import 'protect' from the authMiddleware file ---
import { protect } from '../middleware/authMiddleware.js'; 
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// --- THE FIX: Add the 'protect' middleware before 'hasPermission' on every route ---

// User Management Routes
// router.route('/users')
//     .get(protect, hasPermission('MANAGE_ROLES'), getUsers);

// router.route('/users/assign-role')
//     .put(protect, hasPermission('MANAGE_ROLES'), assignRole);
    
// Report Management Routes
router.route('/reports')
    .get(protect, hasPermission('MANAGE_REPORTS'), getAllReports);

router.route('/reports/:id')
    .get(protect, hasPermission('MANAGE_REPORTS'), getReportById);

router.route('/reports/:id/message')
    .post(protect, hasPermission('MANAGE_REPORTS'), addModeratorMessage);
    
router.route('/reports/:id/action')
    .post(protect, hasPermission('MANAGE_REPORTS'), performModeratorAction);

export default router;