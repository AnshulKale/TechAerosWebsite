import asyncHandler from 'express-async-handler';
import Notification from '../models/notificationModel.js';

/**
 * 1. GetUserNotifications —
 * !Route: GET /api/notifications
 * @desc Returns the 30 most recent notifications for the logged-in user,
 * newest first, along with a total unread count. Used to populate the
 * notification bell in the navbar.
 * @access Private
 */
export const getUserNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30);
  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });
  res.json({ notifications, unreadCount });
});

/**
 * 2. MarkNotificationAsRead —
 * !Route: PATCH /api/notifications/:id/read
 * @desc Marks a single notification as read. The query includes the user ID to
 * ensure users can only mark their own notifications — prevents ID-guessing attacks.
 * @access Private
 */
export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found.');
  }
  res.json({ message: 'Notification marked as read.' });
});
