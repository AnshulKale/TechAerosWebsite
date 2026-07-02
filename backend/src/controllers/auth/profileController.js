import asyncHandler from 'express-async-handler';
import User from '../../models/userModel.js';
import { buildAvatarUrl } from '../../utils/authUtils.js';

/** 1. Get User Profile -
 * !Route: GET /api/auth/profile
 * Returns the authenticated user's profile information. This route is protected by authMiddleware, 
 * which ensures req.user is populated with the logged-in user's data (except password).
 * The controller re-fetches the user from the database to populate the 'avatar' field, 
 * which is an ObjectId ref to an Asset document. It then constructs the avatar URL from the Asset's publicId and internalPath.
*/
export const getUserProfile = asyncHandler(async (req, res) => {
  // Re-fetch with populated refs so we can build the avatar URL.
  // Only select the fields the global session needs — sensitive settings
  // (bio, socialLinks, twoFactor, roblox) are served by getAccountSettings.
  const user = await User.findById(req.user._id)
    .populate('role', 'name -_id')   // only the role name — no _id, no permissions
    .populate('roles', 'name -_id')  // same for multi-role array
    .populate('avatar');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const avatarUrl = buildAvatarUrl(user.avatar);

  res.json({
    // _id is needed by components that compare the session user against other
    // users' content (e.g. ReviewSection's edit/delete-own-review buttons).
    // It's not sensitive — review/profile APIs already expose user IDs publicly.
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    avatarUrl,
    role: user.role,
    roles: user.roles,
    paypalMerchantId: user.paypalMerchantId,
    paypalEmail: user.paypalEmail,
  });
});

/** 1b. Get Account Settings (Authenticated) —
 * !Route: GET /api/auth/settings
 * Returns the sensitive/settings-only fields that are only needed by the
 * account-settings page. Kept separate from getUserProfile so the global
 * AuthContext session never carries verification codes or 2FA details.
 */
export const getAccountSettings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.json({
    bio: user.bio,
    socialLinks: user.socialLinks,
    twoFactor: user.twoFactor,
    emailNotifications: user.emailNotifications,
    roblox: user.roblox
      ? {
          robloxId:                user.roblox.robloxId,
          username:                user.roblox.username,
          pendingUsername:         user.roblox.pendingUsername,
          avatarUrl:               user.roblox.avatarUrl,
          verificationCode:        user.roblox.verificationCode,
          verificationCodeExpires: user.roblox.verificationCodeExpires,
          isVerified:              user.roblox.isVerified,
          verifiedAt:              user.roblox.verifiedAt,
        }
      : null,
  });
});

/** 2. Get Public User Profile -
 * !Route: GET /api/auth/profile/:username
 * Returns public profile information for a user based on their username. This is a public route that does not require authentication.
 */
export const getPublicUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ 
    username: req.params.username 
  })
  .populate('avatar')
  .populate('stores', 'name slug description bannerUrl avatarUrl status');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  
  const avatarUrl = buildAvatarUrl(user.avatar);

  res.json({
    name: user.name,
    username: user.username,
    avatarUrl: avatarUrl,
    bio: user.bio,
    socialLinks: user.socialLinks,
    stores: user.stores,
    createdAt: user.createdAt,
    // Public-safe roblox fields — no verification codes
    roblox: user.roblox?.isVerified
      ? {
          username:   user.roblox.username,
          avatarUrl:  user.roblox.avatarUrl,
          isVerified: true,
        }
      : null,
  });
});


/** 3. Update Profile (Authenticated) -
 * !Route: PUT /api/auth/profile
 * Allows authenticated users to update their profile information (name, username, bio, email, social links). 
 * Avatar updates are handled separately in uploadController.js to manage the Asset document and file storage. 
 * This controller only updates the user document fields. It also ensures that only the fields sent in the request body are updated, 
 * allowing for partial updates without overwriting unspecified fields. After saving, it re-fetches the user with the avatar populated to 
 * construct the avatar URL for the response.
 */
export const updateProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Only update fields that were actually sent — this allows partial updates.
    // e.g. sending only { bio: "hello" } won't accidentally wipe name or email.
    if (req.body.name) user.name = req.body.name;
    if (req.body.username) user.username = req.body.username;
    if (req.body.bio !== undefined) user.bio = req.body.bio;
    if (req.body.email) user.email = req.body.email;
    if (req.body.socialLinks) user.socialLinks = req.body.socialLinks;

    // Avatar is intentionally NOT updated here.
    // Avatar changes go through uploadController.js, which creates an Asset document
    // and links it to the user via user.avatar (an ObjectId ref). There is no
    // plain 'avatarUrl' string field on the schema — writing to it does nothing.

    await user.save();

    // Re-fetch with avatar populated so we can construct the URL for the response.
    // We can't use the saved 'user' object directly because .save() doesn't populate refs.
    const updatedUser = await User.findById(user._id).populate('role').populate('roles').populate('avatar');

    const avatarUrl = buildAvatarUrl(updatedUser.avatar);

    res.status(200).json({
      _id: updatedUser._id,
      name: updatedUser.name,
      username: updatedUser.username,
      email: updatedUser.email,
      bio: updatedUser.bio,
      socialLinks: updatedUser.socialLinks,
      avatarUrl,
      role: updatedUser.role,
      roles: updatedUser.roles,
    });
});