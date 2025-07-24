import User from '../models/userModel.js';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import crypto from 'crypto'; // Add this import at the top
import sendEmail from '../utils/sendEmail.js'; // And this one

const generateTwoFactorSecret = async (req, res) => {
  try {
    const secret = speakeasy.generateSecret({
      name: `YourAppName (${req.user.email})`, // Shows up in the user's authenticator app
    });

    // Temporarily save the secret to the user's document
    req.user.twoFactor.tempSecret = secret.base32;
    await req.user.save();

    // Generate a QR code from the secret's URL
    qrcode.toDataURL(secret.otpauth_url, (err, data_url) => {
      if (err) {
        return res.status(500).json({ message: 'Error generating QR code' });
      }
      res.json({ qrCodeUrl: data_url });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// STAGE 2: Verify the token and activate 2FA
const verifyTwoFactorToken = async (req, res) => {
  const { token } = req.body;
  const user = req.user;

  try {
    const verified = speakeasy.totp.verify({
      secret: user.twoFactor.tempSecret,
      encoding: 'base32',
      token: token,
    });

    if (verified) {
      // If successful, move the temp secret to the permanent secret and enable 2FA
      user.twoFactor.secret = user.twoFactor.tempSecret;
      user.twoFactor.tempSecret = undefined; // Clear the temporary secret
      user.twoFactor.isVerified = true;
      await user.save();
      res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactor: user.twoFactor, // Include the updated 2FA status
      });
    } else {
      res.status(400).json({ message: 'Invalid 2FA token' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};


// STAGE 3: Validate the token during login
const validateTwoFactorToken = async (req, res) => {
  const { token, userId } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const verified = speakeasy.totp.verify({
      secret: user.twoFactor.secret,
      encoding: 'base32',
      token: token,
    });

    if (verified) {
      // If the code is correct, log them in fully
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, accessToken, refreshToken);
      
      res.status(200).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } else {
      res.status(400).json({ message: 'Invalid 2FA token' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

const forgotPassword = async (req, res) => {
  let user; // <-- Declare user here, outside the try block

  try {
    // 1) Get user based on posted email
    user = await User.findOne({ email: req.body.email }); // Assign value inside
    if (!user) {
      // It's better to not reveal if an email exists. Send a success-like response.
      return res.status(200).json({ status: 'success', message: 'If a user with that email exists, a token has been sent.' });
    }

    // 2) Generate the random reset token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // 3) Hash the token and set it on the user model
    user.passwordResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    
    user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    
    await user.save({ validateBeforeSave: false });

    // 4) Send the token back to the user's email
    // NOTE: In development, you can log the URL to the console to test without sending emails
    const resetURL = `http://localhost:3000/reset-password/${resetToken}`;
    console.log('--- PASSWORD RESET LINK (FOR TESTING) ---');
    console.log(resetURL);
    console.log('-----------------------------------------');
    
    // await sendEmail(...) // You can comment this out while testing

    res.status(200).json({ status: 'success', message: 'Token sent to email!' });

  } catch (err) {
    // Now the catch block can access the 'user' variable if it was found
    if (user) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
    }
    
    res.status(500).json({ message: 'There was an error. Try again later.' });
  }
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  
  // User is available from the 'protect' middleware
  const user = await User.findById(req.user._id);

  if (user && (await user.matchPassword(currentPassword))) {
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } else {
    res.status(401).json({ message: 'Invalid current password' });
  }
};

const resetPassword = async (req, res) => {
  try {
    // 1) Get user based on the token
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({ 
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() } // Check if token is not expired
    });

    // 2) If token has not expired, and there is a user, set the new password
    if (!user) {
      return res.status(400).json({ message: 'Token is invalid or has expired' });
    }

    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // 3) Log the user in, send JWT
    // You can call your token generation logic here to automatically log them in
    res.status(200).json({ status: 'success', message: 'Password reset successfully.' });

  } catch (err) {
    res.status(500).json({ message: 'Error resetting password.' });
  }
};

const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
};

// Helper to set both cookies
const setTokenCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    // maxAge: 15 * 60 * 1000, // 15 minutes
    maxAge: 5000,
    
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const lowerCaseEmail = email.toLowerCase(); // <-- ADD THIS LINE

  const user = await User.findOne({ email : lowerCaseEmail }); // <-- USE lowerCaseEmail HERE

  if (user && (await user.matchPassword(password))) {
    // Re-enable the 2FA check
    if (user.twoFactor && user.twoFactor.isVerified) {
      // If 2FA is enabled, send the temporary response
      return res.status(200).json({
        message: 'Please enter your 2FA token.',
        twoFactorRequired: true,
        userId: user._id,
      });
    } else {
      // If no 2FA, log them in fully by generating tokens and setting cookies
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      setTokenCookies(res, accessToken, refreshToken);

      // Send back the user object so the frontend AuthContext can be updated
      res.status(200).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      });
    }
  } else {
    res.status(401).json({ message: 'Invalid email or password' });
  }
};

const registerUser = async (req, res) => {
  // ... (logic to create user) ...
  // Add 'username' to the destructured properties
  const { name, username, email, password } = req.body; 
  const userExists = await User.findOne({ email: email.toLowerCase() });
  console.log("Register endpoint hit with:", req.body);

  // You should also check if the username is taken
  const registerUser = async (req, res) => {
  // ... (logic to create user) ...
  // Add 'username' to the destructured properties
  const { name, username, email, password } = req.body; 
  const userExists = await User.findOne({ email: email.toLowerCase() });
  // You should also check if the username is taken
  const usernameExists = await User.findOne({ username });

  if (userExists) {
    return res.status(400).json({ message: 'A user with that email already exists.' });
  }

  if (usernameExists) {
    return res.status(400).json({ message: 'That username is already taken.' });
  }

  // Add 'username' when creating the new user
  const user = await User.create({ name, username, email, password });
  
  if (user) {
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    setTokenCookies(res, accessToken, refreshToken);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
    });
  } else {
    res.status(400).json({ message: 'Invalid user data' });
  }
};
  const usernameExists = await User.findOne({ username });

  if (userExists) {
    return res.status(400).json({ message: 'A user with that email already exists.' });
  }

  if (usernameExists) {
    return res.status(400).json({ message: 'That username is already taken.' });
  }

  // Add 'username' when creating the new user
  const user = await User.create({ name, username, email, password });
  
  if (user) {
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    setTokenCookies(res, accessToken, refreshToken);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
    });
  } else {
    res.status(400).json({ message: 'Invalid user data' });
  }
};

const logoutUser = (req, res) => {
  res.cookie('accessToken', '', {
    httpOnly: true,
    expires: new Date(0),
  });
  res.cookie('refreshToken', '', {
    httpOnly: true,
    expires: new Date(0),
  });
  res.status(200).json({ message: 'Logged out successfully' });
};

const refreshAccessToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ message: 'Not authorized, no refresh token' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    // If everything is good, issue a new access token
    const newAccessToken = generateAccessToken(user._id);

    res.cookie('accessToken', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== 'development',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.status(200).json({ message: 'Token refreshed successfully' });

  } catch (error) {
    return res.status(403).json({ message: 'Forbidden. Invalid refresh token.' });
  }
};

const getUserProfile = async (req, res) => {
  // The 'protect' middleware has already fetched the user and attached it to req.user
  if (req.user) {
    res.json({
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
};




export { registerUser, loginUser, logoutUser, getUserProfile, 
         refreshAccessToken, generateTwoFactorSecret, verifyTwoFactorToken, validateTwoFactorToken, forgotPassword, resetPassword, changePassword};