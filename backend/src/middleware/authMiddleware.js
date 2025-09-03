import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';
import Role from '../models/roleModel.js';

// --- Helper functions to generate tokens ---
const generateAccessToken = (userId) => {
  // Note: Using '15m' for a real app is more common than 5s
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
};

// This single middleware now handles both auth and refreshing the token.
export const authMiddleware = async (req, res, next) => {
  const accessToken = req.cookies.accessToken;
  const refreshToken = req.cookies.refreshToken;

  // 1. Check for Access Token
  if (accessToken) {
    try {
      const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
      // --- FIX #1: Added .populate('role') here ---
      req.user = await User.findById(decoded.userId).select('-password').populate('role');
      return next(); // Token is valid, user is attached, move on.
    } catch (error) {
      // Access token is expired or invalid, so we'll try to refresh it below.
    }
  }

  // 2. If no valid access token, try to use Refresh Token
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      
      // --- FIX #2: Correctly find the user and populate their role ---
      const user = await User.findById(decoded.userId).populate('role').select('-password');

      if (user) {
        // --- FIX #3: Logic is now correct. Generate new tokens for the found user. ---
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

        // Attach the user to the request
        req.user = user;
      }
      return next(); // Move on, whether we found a user or not.
    } catch (error) {
      // Refresh token is also invalid. Clear cookies.
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      return next(); // Move on without a user.
    }
  }
  
  // If no tokens at all
  next();
};


// Middleware to protect routes that require a logged-in user
export const protect = (req, res, next) => {
  if (req.user) {
    next();
  } else {
    res.status(401).json({ message: 'Not authorized, please log in.' });
  }
};

// Your original permission middleware is now used AFTER the auth middleware.
// We've already improved it to handle the 'admin' case.
// No changes needed for it.