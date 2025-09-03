import express from 'express';
import { getAllUsers, updateUserRole, getAllRoles } from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

// Route to get all users, requires 'view_all_users' permission
router.get('/users', protect, hasPermission('view_all_users'), getAllUsers);

// Route to get all roles, requires 'assign_user_roles' permission
router.get('/roles', protect, hasPermission('assign_user_roles'), getAllRoles);

// Route to update a user's role, requires 'assign_user_roles' permission
router.put('/users/:id/role', protect, hasPermission('assign_user_roles'), updateUserRole);

export default router;