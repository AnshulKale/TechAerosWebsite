import express from 'express';
import { createAttributeField } from '../controllers/attributeFieldController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';
import { hasPermission } from '../middleware/permissionMiddleware.js';

const router = express.Router();

router.route('/').post(authMiddleware, protect, hasPermission('MANAGE_ATTRIBUTES'), createAttributeField);

export default router;