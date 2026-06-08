import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';

/**
 * SearchUsers —
 * !Route: GET /api/users/search?q=...
 * @desc  Returns up to 10 users whose username or name contains the query
 *        string (case-insensitive). Never returns the requesting user.
 *        Only exposes public fields: _id, username, name, avatarUrl.
 * @access Private (must be logged in to gift)
 */
export const searchUsers = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q || q.length < 2) return res.json([]);

  const regex = new RegExp(q, 'i');

  const users = await User.find({
    _id:      { $ne: req.user._id },
    $or: [
      { username: regex },
      { name: regex },
    ],
  })
    .select('_id username name avatarUrl')
    .limit(10)
    .lean();

  res.json(users);
});
