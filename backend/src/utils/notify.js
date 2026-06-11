import Notification from '../models/notificationModel.js';

/**
 * notify(userId, message, link?) — fire-and-forget notification creation.
 *
 * Event-driven notifications: call this wherever something happens that the
 * user would care about (purchase completed, sale made, credits added,
 * obfuscation finished, tier activated…). Never throws — a failed
 * notification must not break the action that triggered it.
 */
export const notify = async (userId, message, link = undefined) => {
  if (!userId || !message) return;
  try {
    await Notification.create({ user: userId, message, link });
  } catch (err) {
    console.error('[NOTIFY] failed to create notification:', err.message);
  }
};
