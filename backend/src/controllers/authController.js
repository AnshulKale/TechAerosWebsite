import User from '../models/userModel.js';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import axios from 'axios';

//Token Helper Functions
const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, {expiresIn: '15m'});
};

const generateRefreshToken = (userId) => {
  return jwt.sign ({userId}, process.env.JWT_REFRESH_SECRET, {expiresIn: '7d'});
}

const setTokenCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};


//Controller Functions

//1 . Register User
export const registerUser = async (req,res) => {
  const {name, username, email, password} = req.body;
  try{
    const userExists = await User.findOne({email: email.toLowerCase()});
    if(userExists){
      return res.status(400).json({message: 'A user with that email already exists.'});
    }
    const usernameExists = await User.findOne({username});
    if(usernameExists){
      return res.status(400).json({message: 'A user with that username already exists.'});
    }
    const user = await User.create({ name, username, email, password});
    if(user) {
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, accessToken, refreshToken);
      res.status(200).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });
    } else {
      res.status(400).json({ message: 'Invalid User Data'})
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message})
  }
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ message: 'A valid email is required.' });
  }
  const lowerCaseEmail = email.toLowerCase();
  const user = await User.findOne({email: lowerCaseEmail});

  if(user && (await user.matchPassword(password))){
    if(user.twoFactor && user.twoFactor.isVerified == true){
      res.status(200).json({
        message: 'Please enter your 2FA token.',
        twoFactorRequired: true,
        userId: user._id,
      });
    } else {
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, accessToken, refreshToken);
      res.status(200).json({
        _id: user._id,
        name: user.email,
        role: user.role,
      });
    }
  } else{
    res.status(401).json({message: `Invalid Email or Password`});
  }
};

export const logoutUser = async (req, res) => {
  res.cookie('accessToken', '', {httpOnly: true, expires: new Date(0)});
  res.cookie('refreshToken', '', {httpOnly: true, expires: new Date(0)});
  res.status(200).json({message: 'User logged out Successfully'});
};

export const getUserProfile = async (req, res) => {
  // Add this line to re-fetch the user with their role details populated
  const user = await User.findById(req.user._id).populate('role').populate('avatar');

  if (user) {

    const avatarUrl = user.avatar 
      ? `${process.env.BASE_URL}/avatars/${user.avatar.publicId}.${user.avatar.internalPath.split('.').pop()}`
      : null;
    // This part sends the complete user profile to the frontend
    res.json({
      _id: user._id,
      name: user.name,
      username: user.username, // Make sure to include all necessary fields
      email: user.email,
      role: user.role,
      bio: user.bio, // This will now be the full role object
      twoFactor: user.twoFactor,
      stores: user.stores,
      paypalMerchantId: user.paypalMerchantId,
      avatarUrl: avatarUrl,
      socialLinks: user.socialLinks,
    });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
};

/**
 * @desc   Fetch a user's public profile by username
 * @route  GET /api/auth/profile/:username
 * @access Public
 */
export const getPublicUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ 
      username: req.params.username 
    })
    .populate('avatar') // Populate the avatar asset
    .populate('stores', 'name slug banner'); // Populate the user's stores

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Construct the full, absolute URL for the avatar
    const avatarUrl = user.avatar 
      ? `${process.env.BASE_URL}/avatars/${user.avatar.publicId}.${user.avatar.internalPath.split('.').pop()}`
      : null;

    // Only send back public-safe information
    res.json({
      name: user.name,
      username: user.username,
      avatarUrl: avatarUrl,
      bio: user.bio,
      socialLinks: user.socialLinks,
      stores: user.stores, // Send the user's stores
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error("Error fetching public profile:", error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const refreshAccessToken = async (req,res) => {
  const refreshToken = req.cookies.refreshToken;
  if(!refreshToken)
  {
    return res.status(401).json({message: 'Not authorized, User not found'});
  }
  try{
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = findById(decoded.user_id);
    if(!user)
    {
      res.status(401).json({message: 'Not authorized, User not found'});
    }
    const newAccessToken = generateAccessToken(user._id);
    res.cookie('accessToken', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== 'development',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });
    res.status(200).json({ message: 'Token refreshed successfully' });
  } catch (error) {
    return res.status(403).json({ message: 'Forbidden. Invalid refresh token.' });
  }
};

export const generateTwoFactorSecret = async (req, res) => {
  try{
    const secret = speakeasy.generateSecret({name: `TechAeros (${req.user.email})`});
    req.user.twoFactor.tempSecret = secret.base32;
    await req.user.save();
    qrcode.toDataURL(secret.otpauth_url, (err, data_url) => {
      if(err) {
        return res.status(500).json({message: 'Error generating QR code'});
      }
      res.json({
        qrCodeUrl: data_url,
      })
    })
  } catch (err){
    res.status(500).json({message: 'Server Error'});
  }
};


export const verifyTwoFactorToken = async (req, res) => {
  const { token } = req.body;
  const { user } = req;
  try {
    const verified = speakeasy.totp.verify({
      secret: user.twoFactor.tempSecret,
      encoding: 'base32',
      token,
    });
    if (verified) {
      user.twoFactor.secret = user.twoFactor.tempSecret;
      user.twoFactor.tempSecret = undefined;
      user.twoFactor.isVerified = true;
      const updatedUser = await user.save();
      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        twoFactor: updatedUser.twoFactor,
      });
    } else {
      res.status(400).json({ message: 'Invalid 2FA token' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

export const validateTwoFactorToken = async (req, res) => {
  const { token, userId } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const verified = speakeasy.totp.verify({
      secret: user.twoFactor.secret,
      encoding: 'base32',
      token,
    });
    if (verified) {
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, accessToken, refreshToken);
      res.status(200).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });
    } else {
      res.status(400).json({ message: 'Invalid 2FA token' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

export const forgotPassword = async (req, res) => {
  let user;
  try {
    user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(200).json({ status: 'success', message: 'If a user with that email exists, a token has been sent.' });
    }
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });
    const resetURL = `http://localhost:3000/reset-password/${resetToken}`;
    // await sendEmail(...)
    res.status(200).json({ status: 'success', message: 'Token sent to email!' });
  } catch (err) {
    if (user) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }
    res.status(500).json({ message: 'There was an error. Try again later.' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });
    if (!user) {
      return res.status(400).json({ message: 'Token is invalid or has expired' });
    }
    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    res.status(200).json({ status: 'success', message: 'Password reset successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error resetting password.' });
  }
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);
  if (user && (await user.matchPassword(currentPassword))) {
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } else {
    res.status(401).json({ message: 'Invalid current password' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // This logic checks for each field individually.
    // If the request only contains `avatarUrl`, it will only update that field.
    if (req.body.name) user.name = req.body.name;
    if (req.body.username) user.username = req.body.username;
    if (req.body.bio !== undefined) user.bio = req.body.bio;
    if (req.body.email) user.email = req.body.email;
    if (req.body.socialLinks) user.socialLinks = req.body.socialLinks;
    
    // --- THIS IS THE CRUCIAL FIX ---
    // It explicitly looks for `avatarUrl` in the request and updates the user document.
    if (req.body.avatarUrl) {
      user.avatarUrl = req.body.avatarUrl;
    }
    // --- END OF FIX ---

    const updatedUser = await user.save();

    res.status(200).json({
      // ... sends back all the updated user data
      _id: updatedUser._id,
      name: updatedUser.name,
      username: updatedUser.username,
      email: updatedUser.email,
      bio: updatedUser.bio,
      socialLinks: updatedUser.socialLinks,
      avatarUrl: updatedUser.avatarUrl,
      role: updatedUser.role,
    });
    
  } catch (error) {
    console.error("Profile update failed:", error);
    res.status(400).json({ message: 'Profile update failed', error: error.message });
  }
};

// Helper function to get a PayPal Access Token for your app
const getPayPalAccessToken = async () => {
    const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    try {
        const response = await axios.post(`${process.env.PAYPAL_API_BASE}/v1/oauth2/token`, 'grant_type=client_credentials', {
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response.data.access_token;
    } catch (error) {
        console.error('Failed to get PayPal Access Token:', error.response ? error.response.data : error.message);
        throw new Error('Could not authenticate with PayPal.');
    }
};

/**
 * @desc   Disconnect a user's PayPal account
 * @route  DELETE /api/auth/paypal
 * @access Private
 */
export const disconnectPayPal = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user || !user.paypalMerchantId) {
      return res.status(404).json({ message: 'User or PayPal connection not found' });
    }

    // --- THIS IS THE CORRECTED LOGIC ---
    // 1. Get an access token for your application
    const accessToken = await getPayPalAccessToken();
    // 2. Use your existing PAYPAL_CLIENT_ID as the Partner ID
    const clientId = process.env.PAYPAL_CLIENT_ID; 
    const merchantId = user.paypalMerchantId;

    // 3. Make an API call to PayPal to terminate the relationship
    await axios.post(
      `${process.env.PAYPAL_API_BASE}/v1/customer/partners/${clientId}/merchant-integrations/${merchantId}`,
      {}, // Empty body
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    // --- END OF CORRECTION ---

    // 4. If the PayPal API call is successful, then clear the fields in your database
    user.paypalMerchantId = null;
    user.paypalEmail = null;

    const updatedUser = await user.save();

    res.status(200).json({
      paypalMerchantId: updatedUser.paypalMerchantId,
      paypalEmail: updatedUser.paypalEmail,
    });
    
  } catch (error) {
    console.error("PayPal disconnect failed:", error.response ? error.response.data : error.message);
    console.error("PayPal disconnect failed. Full error object:", error);
    res.status(500).json({ message: 'Failed to disconnect PayPal account.' });
  }
};