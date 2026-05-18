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
export const registerUser = asyncHandler(async (req,res) => {
  const {name, username, email, password} = req.body;
  const userExists = await User.findOne({email: email.toLowerCase()});
  if(userExists){
    return res.status(400).json({message: 'A user with that email already exists.'});
  }
  const usernameExists = await User.findOne({username});
  if(usernameExists){
    return res.status(400).json({message: 'A user with that username already exists.'});
  }

  const defaultRole = await Role.findOne({ name: 'user' });
  if(!defaultRole) {
    return res.status(500).json({message: 'Default user role not found. Please contact support.'});
  }

  // User.create will trigger the pre-save hook in userModel.js which will 
  // autommatically hash the password before saving to the database.
  const user = await User.create({ name, username, email, password, role: defaultRole._id});
  
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  setTokenCookies(res, {accessToken, refreshToken});
  res.status(200).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
});

/** 2 . Login User -
 * !Route: POST /api/auth/login
 * Authenticates a user with email and password. If 2FA is enabled, it prompts for the 2FA token instead of logging in directly.
 * If 2FA is not enabled, it generates JWTs and sets them as cookies just like in registerUser, then sends back user info.
*/
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!validator.isEmail(email)) {
    return res.status(400).json({ message: 'A valid email is required.' });
  }

  const lowerCaseEmail = email.toLowerCase();
  const user = await User.findOne({email: lowerCaseEmail}).populate('role');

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
      });
    }
  } else{
    res.status(401).json({message: `Invalid Email or Password`});
  }
});

/** 3 . Logout User -
 * !Route: POST /api/auth/logout
 * Clears auth cookies by setting them to empty strings with a past expiry date.
 * JWTs are stateless — the server holds no session, so "logout" is purely
 * about removing the tokens from the browser. A stolen token remains valid
 * until it expires naturally (15 min for access tokens).
*/
export const logoutUser = asyncHandler(async (req, res) => {
  setTokenCookies(res, { accessToken: '', refreshToken: '' });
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