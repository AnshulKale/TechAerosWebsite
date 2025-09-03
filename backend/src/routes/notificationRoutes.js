import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getUserNotifications, markNotificationAsRead } from '../controllers/notificationController.js';

/**
 * @purpose Defines the API endpoints for fetching and updating notifications.
 */
const router = express.Router();

router.route('/')
  .get(protect, getUserNotifications); // Get notifications for the logged-in user

router.route('/:id/read')
  .put(protect, markNotificationAsRead); // Mark a specific notification as read

export default router;

