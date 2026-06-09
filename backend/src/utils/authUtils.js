import jwt from 'jsonwebtoken';
/** 
 * * JWT Token Generation and Cookie Management
*/

// Short-lived Access Token (15 min) sent with every api request to prove identity. Stored in httpOnly cookie to prevent XSS access.
export const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, {expiresIn: '15m'});
};

// Long-Lived Refresh Token (7 days) used to get new access tokens without re-login. Also httpOnly cookie.
export const generateRefreshToken = (userId) => {
  return jwt.sign ({userId}, process.env.JWT_REFRESH_SECRET, {expiresIn: '7d'});
}

// Helper function to set both access and refresh tokens as httpOnly cookies in the response. Called after successful login or token refresh.
// COOKIE_DOMAIN should be set to '.techaeros.online' in production so cookies are shared across
// api.techaeros.online and techaeros.online — required for SSR pages that forward cookies server-side.
const cookieDomain = process.env.COOKIE_DOMAIN || undefined;

export const setTokenCookies = (res, { accessToken, refreshToken }) => {
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: process.env.NODE_ENV === 'development' ? 'lax' : 'none',
    ...(cookieDomain && { domain: cookieDomain }),
  };
  if(accessToken){
    res.cookie('accessToken', accessToken, { ...base, maxAge: 15 * 60 * 1000 });
  }
  if(refreshToken){
    res.cookie('refreshToken', refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
  }
};

/**
 * Constructs the public URL for an avatar asset.
 * Returns null if no avatar is linked.
 * @param {Object|null} avatarAsset - Populated Asset document from user.avatar
 */
export const buildAvatarUrl = (avatarAsset) => {
  if(!avatarAsset) return null;
  const ext = avatarAsset.internalPath.split('.').pop();
  return `${process.env.BASE_URL}/api/avatars/${avatarAsset.publicId}.${ext}`;
}