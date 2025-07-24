import express from 'express';
import { createAttributeField } from '../controllers/attributeFieldController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Only logged-in admins can create new attributes
router.route('/').post(protect, admin, createAttributeField);

export default router;