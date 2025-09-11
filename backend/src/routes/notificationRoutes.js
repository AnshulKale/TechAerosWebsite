import express from 'express';
import { getUserNotifications, markNotificationAsRead } from '../controllers/notificationController.js';
import { authMiddleware, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(authMiddleware, protect, getUserNotifications);
router.route('/:id/read').put(authMiddleware, protect, markNotificationAsRead);

export default router;