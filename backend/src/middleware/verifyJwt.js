import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

export const verifyJwt = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized: No token' });

  try {
    // Decode token using the correct secret
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // ⬇️ Change here: use `username` from the token payload instead of `userId`
    req.user = await User.findOne({ username: decoded.username }).select('-password');

    if (!req.user) {
      return res.status(401).json({ message: 'User not found' });
    }

    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};
