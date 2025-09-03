import express from 'express';
import { getUsers, assignRole } from '../controllers/adminController.js';
// Import the new controller functions
import { 
    getAllReports, 
    getReportById, 
    addModeratorMessage, 
    performModeratorAction 
} from '../controllers/adminReportController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// Existing User Management Routes
router.route('/users')
    .get(authMiddleware, hasPermission('MANAGE_ROLES'), getUsers);

router.route('/users/assign-role')
    .put(authMiddleware, hasPermission('MANAGE_ROLES'), assignRole);
    
// --- Add the new Report Management Routes below ---

router.route('/reports')
    .get(authMiddleware, hasPermission('MANAGE_REPORTS'), getAllReports);

router.route('/reports/:id')
    .get(authMiddleware, hasPermission('MANAGE_REPORTS'), getReportById);

router.route('/reports/:id/message')
    .post(authMiddleware, hasPermission('MANAGE_REPORTS'), addModeratorMessage);
    
router.route('/reports/:id/action')
    .post(authMiddleware, hasPermission('MANAGE_REPORTS'), performModeratorAction);


export default router;