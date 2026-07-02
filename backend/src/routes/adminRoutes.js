import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';
import {
  getAllReports,
  getReportById,
  addModeratorMessage,
  performModeratorAction,
} from '../controllers/adminReportController.js';
import {
  getUsers,
  setUserRoles,
  getRoles,
  getPermissions,
  createRole,
  updateRole,
  deleteRole,
  migrateRoles,
} from '../controllers/adminController.js';
import {
  lookupUserGrants,
  grantStoreTier,
  grantObfuscatorCredits,
} from '../controllers/adminGrantsController.js';
import {
  lookupGiftRecipient,
  searchGiftableProducts,
  giftProductToUser,
} from '../controllers/adminGiftsController.js';

const router = express.Router();

// ─── User management ──────────────────────────────────────────────────────────
router.get('/users',                protect, hasPermission('MANAGE_USERS'), getUsers);
router.patch('/users/:id/roles',    protect, hasPermission('MANAGE_USERS'), setUserRoles);

// ─── Role / permission management ─────────────────────────────────────────────
router.get('/roles',                protect, hasPermission('MANAGE_ROLES'), getRoles);
router.post('/roles',               protect, hasPermission('MANAGE_ROLES'), createRole);
router.patch('/roles/:id',          protect, hasPermission('MANAGE_ROLES'), updateRole);
router.delete('/roles/:id',         protect, hasPermission('MANAGE_ROLES'), deleteRole);

// Permission registry (read-only — frontend renders checkboxes from this)
router.get('/permissions',          protect, hasPermission('MANAGE_ROLES'), getPermissions);

// One-time migration — seeds canonical roles + converts legacy single-role users
router.post('/migrate-roles',       protect, hasPermission('MANAGE_ROLES'), migrateRoles);

// ─── Grants (tiers, obfuscator credits, future entitlements) ─────────────────
router.get('/grants/lookup',              protect, hasPermission('MANAGE_USERS'), lookupUserGrants);
router.patch('/grants/store-tier',        protect, hasPermission('MANAGE_USERS'), grantStoreTier);
router.post('/grants/obfuscator-credits', protect, hasPermission('MANAGE_USERS'), grantObfuscatorCredits);

// ─── Gifts (give users products for free, tagged as admin gifts) ─────────────
router.get('/gifts/user-lookup',    protect, hasPermission('MANAGE_USERS'), lookupGiftRecipient);
router.get('/gifts/product-search', protect, hasPermission('MANAGE_USERS'), searchGiftableProducts);
router.post('/gifts',               protect, hasPermission('MANAGE_USERS'), giftProductToUser);

// ─── Report management ────────────────────────────────────────────────────────
router.get('/reports',              protect, hasPermission('MANAGE_REPORTS'), getAllReports);
router.get('/reports/:id',          protect, hasPermission('MANAGE_REPORTS'), getReportById);
router.post('/reports/:id/message', protect, hasPermission('MANAGE_REPORTS'), addModeratorMessage);
router.post('/reports/:id/action',  protect, hasPermission('MANAGE_REPORTS'), performModeratorAction);

export default router;
