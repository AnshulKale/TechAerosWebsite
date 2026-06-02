import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';
import { generateAccessToken, generateRefreshToken, setTokenCookies } from '../utils/authUtils.js';


/** 1. This middleware checks for the presence of an Access Token in the cookies.
 *  2. If the Access Token is valid, it attaches the user to the request and calls next().
 *  3. If the Access Token is missing or invalid, it checks for a Refresh Token.
 *  4. If the Refresh Token is valid, it issues new tokens, sets them in cookies, attaches the user to the request, and calls next().
 *  5. If neither token is valid, it clears any existing tokens and calls next() without attaching a user.
 */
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
      req.user = await User.findById(decoded.userId).select('-password').populate('role').populate('roles');
      return next();
    } catch (error) {
      // If token is expired or invalid, we fall through to try the refresh token.
    }
  }

  // 2. If no valid access token, try to use the Refresh Token
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      
      const user = await User.findById(decoded.userId).populate('role').populate('roles').select('-password');

      if (user) {
        // If the refresh is successful, issue a new set of tokens.
        const newAccessToken = generateAccessToken(user._id);
        const newRefreshToken = generateRefreshToken(user._id);

        setTokenCookies(res, { accessToken: newAccessToken, refreshToken: newRefreshToken });

        req.user = user;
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