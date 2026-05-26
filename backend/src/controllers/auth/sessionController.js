import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../../models/userModel.js';
import Role from '../../models/roleModel.js';
import validator from 'validator';
import { generateAccessToken, generateRefreshToken, setTokenCookies } from '../../utils/authUtils.js';

/** 1 . Register User -
  * !Route: POST /api/auth/register 
  * Creates a new user account into the database
  * Calls the generateAccessToken and generateRefreshToken functions to create JWTs, then uses setTokenCookies to 
  * send them as httpOnly cookies in the response. Finally, it sends back the user's basic info. 
*/
// Shared password strength validator — called from register and change-password
export const validatePassword = (password) => {
  if (!password || password.length < 8)
    return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password))
    return 'Password must contain at least one uppercase letter.';
  if (!/[0-9]/.test(password))
    return 'Password must contain at least one number.';
  if (!/[^A-Za-z0-9]/.test(password))
    return 'Password must contain at least one special character.';
  return null; // valid
};

export const registerUser = asyncHandler(async (req,res) => {
  const {name, username, email, password} = req.body;

  const pwError = validatePassword(password);
  if (pwError) return res.status(400).json({ message: pwError });

  const userExists = await User.findOne({email: email.toLowerCase()});
  if(userExists){
    return res.status(400).json({message: 'A user with that email already exists.'});
  }
  const usernameExists = await User.findOne({username});
  if(usernameExists){
    return res.status(400).json({message: 'A user with that username already exists.'});
  }

  // Look for 'member' (post-migration) first, fall back to legacy 'user' role name.
  const defaultRole = await Role.findOne({ name: 'member' })
    ?? await Role.findOne({ name: 'user' });
  if (!defaultRole) {
    return res.status(500).json({ message: 'Default member role not found. Please run the role migration in the admin panel.' });
  }

  const user = await User.create({ name, username, email, password, roles: [defaultRole._id] });

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  setTokenCookies(res, { accessToken, refreshToken });
  res.status(200).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    roles: [defaultRole],
  });
});

/** 2 . Login User -
 * !Route: POST /api/auth/login
 * Authenticates a user with email and password. If 2FA is enabled, it prompts for the 2FA token instead of logging in directly.
 * If 2FA is not enabled, it generates JWTs and sets them as cookies just like in registerUser, then sends back user info.
*/
export const loginUser = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier) {
    return res.status(400).json({ message: 'Email or username is required.' });
  }

  // Decide whether the identifier looks like an email or a username
  const isEmail = validator.isEmail(identifier);
  const user = await (isEmail
    ? User.findOne({ email: identifier.toLowerCase() })
    : User.findOne({ username: identifier.toLowerCase() })
  ).populate('role').populate('roles');

  if(user && (await user.matchPassword(password))) {
    if(user.twoFactor && user.twoFactor.isVerified === true){
      res.status(200).json({
        message: 'Please enter your 2FA token.',
        twoFactorRequired: true,
        userId: user._id,
      });
    } else {
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, {accessToken, refreshToken});
      res.status(200).json({
        _id: user._id,
        name: user.name,
        role: user.role,
        roles: user.roles,
      });
    }
  } else {
    res.status(401).json({ message: 'Invalid credentials. Check your email/username and password.' });
  }
});

/** 3 . Logout User -
 * !Route: POST /api/auth/logout
 * Clears auth cookies by calling res.clearCookie() with the exact same options
 * used when setting them. The browser matches cookies by path + domain + secure +
 * sameSite — if any of these differ, the cookie won't be deleted.
 *
 * NOTE: Do NOT pass empty strings to setTokenCookies — '' is falsy in JS,
 * so the if(accessToken) guards inside setTokenCookies silently skip both cookies.
*/
export const logoutUser = asyncHandler(async (req, res) => {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: process.env.NODE_ENV === 'development' ? 'lax' : 'none',
  };
  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
  res.status(200).json({ message: 'Logged out successfully.' });
});

/** 4. Refresh Access Token - 
 * !Route: POST /api/auth/refresh-token
 * Manually refreshes the access token using the refresh token cookie.
 * In practice this is rarely needed — authMiddleware silently handles
 * token refresh on every request. This route exists as an explicit fallback.
*/
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if(!refreshToken)
  {
    return res.status(401).json({message: 'Not authorized, User not found'});
  }
  
  // jwt.verify throws if the token is expired or tampered with.
  // If this line runs without throwing, the token is valid.
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

  const user = await User.findById(decoded.userId);
  if(!user)
  {
    return res.status(401).json({message: 'Not authorized, User not found'});
  }

  const newAccessToken = generateAccessToken(user._id);
  setTokenCookies(res, { accessToken: newAccessToken });

  res.status(200).json({ message: 'Token refreshed successfully' });
});