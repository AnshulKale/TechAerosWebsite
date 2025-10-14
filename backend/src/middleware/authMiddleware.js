import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';
import Role from '../models/roleModel.js';

// --- Helper functions to generate tokens ---
const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
};

// This is the primary authentication middleware for the application.
export const authMiddleware = async (req, res, next) => {
  if (req.method === 'OPTIONS') {
    return next();
  }
  const accessToken = req.cookies.accessToken;
  const refreshToken = req.cookies.refreshToken;

  // 1. Check for a valid Access Token first (this is the most common path)
  if (accessToken) {
    try {
      const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
      
      // --- THIS IS THE CRITICAL FIX ---
      // We MUST populate the 'role' here to get its name and permissions.
      req.user = await User.findById(decoded.userId).select('-password').populate('role');
      
      return next(); // Token is valid, user is attached, move on.
    } catch (error) {
      // If token is expired or invalid, we fall through to try the refresh token.
    }
  }

  // 2. If no valid access token, try to use the Refresh Token
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      
      // The role is also correctly populated here.
      const user = await User.findById(decoded.userId).populate('role').select('-password');

      if (user) {
        // If the refresh is successful, issue a new set of tokens.
        const newAccessToken = generateAccessToken(user._id);
        const newRefreshToken = generateRefreshToken(user._id);

        res.cookie('accessToken', newAccessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV !== 'development',
          sameSite: 'strict',
          maxAge: 15 * 60 * 1000, // 15 minutes
        });
        res.cookie('refreshToken', newRefreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV !== 'development',
          sameSite: 'strict',
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        req.user = user; // Attach the newly refreshed user to the request
      }
      return next();
    } catch (error) {
      // If refresh token is also invalid, clear cookies and move on.
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      return next();
    }
  }
  
  // If no tokens were provided at all, just move on.
  next();
};


// This is a route protection middleware. It should be used AFTER authMiddleware.
// It ensures that a user is actually logged in.
export const protect = (req, res, next) => {
  if (req.user) {
    next();
  } else {
    res.status(401).json({ message: 'Not authorized, please log in.' });
  }
};