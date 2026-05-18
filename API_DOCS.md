# TechAeros — API Documentation

This file is built while learning the codebase. Each section covers one domain.
Format: method, route, purpose, auth, request, response, which function handles it, notes.

**Auth required** means the request must have a valid `accessToken` httpOnly cookie.
The `authMiddleware` runs globally on every request and silently refreshes tokens if needed.

---

## Table of Contents
- [Auth — `/api/auth`](#auth)
- [Products — `/api/products`](#products) *(coming soon)*
- [Categories — `/api/categories`](#categories) *(coming soon)*
- [Cart — `/api/cart`](#cart) *(coming soon)*
- [Orders — `/api/orders`](#orders) *(coming soon)*
- [PayPal — `/api/paypal`](#paypal) *(coming soon)*
- [Uploads — `/api/uploads`](#uploads) *(coming soon)*
- [Stores — `/api/stores`](#stores) *(coming soon)*
- [Analytics — `/api/analytics`](#analytics) *(coming soon)*
- [Notifications — `/api/notifications`](#notifications) *(coming soon)*
- [Reports — `/api/reports`](#reports) *(coming soon)*
- [Admin — `/api/admin`](#admin) *(coming soon)*
- [Licenses — `/api/licenses`](#licenses) *(coming soon)*

---

## Auth

Base path: `/api/auth`
Controller file: `backend/src/controllers/authController.js`

---

### POST `/api/auth/register`

**Purpose:** Create a new user account, hash the password, and issue auth cookies.  
**Auth required:** No

**Request body:**
```json
{
  "name": "Atharva",
  "username": "atharva",
  "email": "atharva@gmail.com",
  "password": "secret123"
}
```

**Response 200:**
```json
{
  "_id": "64a3f...",
  "name": "Atharva",
  "email": "atharva@gmail.com",
  "role": "64b1c..."
}
```

**Sets cookies:** `accessToken` (15 min), `refreshToken` (7 days)

**Controller:** `registerUser`

**Notes:**
- The password is never stored in plain text. Before the DB write, the `userSchema.pre('save')` hook in `userModel.js` intercepts it and runs `bcrypt.hash()` automatically.
- Username must be unique and match the regex `/^[a-zA-Z0-9_]+$/` (no spaces, no special characters).
- Email is lowercased on the server — never trust the client to do normalization.
- Both tokens are set as `httpOnly` cookies — JavaScript on the frontend cannot read them, protecting against XSS token theft.

---

### POST `/api/auth/login`

**Purpose:** Verify credentials. If 2FA is enabled, returns a challenge instead of issuing tokens.  
**Auth required:** No

**Request body:**
```json
{
  "email": "atharva@gmail.com",
  "password": "secret123"
}
```

**Response 200 (no 2FA):**
```json
{
  "_id": "64a3f...",
  "name": "atharva@gmail.com",
  "role": "64b1c..."
}
```

**Response 200 (2FA enabled — no tokens issued yet):**
```json
{
  "message": "Please enter your 2FA token.",
  "twoFactorRequired": true,
  "userId": "64a3f..."
}
```

**Sets cookies:** `accessToken` + `refreshToken` — only if 2FA is NOT enabled.

**Controller:** `loginUser`

**Notes:**
- Password check uses `user.matchPassword(password)` — a custom method on the Mongoose schema that runs `bcrypt.compare()` under the hood.
- If 2FA is active, the frontend receives `twoFactorRequired: true` and must show a TOTP input, then call `/api/auth/2fa/validate` with the code and userId.
- Email is lowercased before the DB lookup so casing doesn't cause a missed match.
- **Known issue:** The email validation only checks `typeof email !== 'string'`. Should use a proper regex or `validator.isEmail()`.

---

### POST `/api/auth/logout`

**Purpose:** Clear auth cookies and end the session.  
**Auth required:** No (cookies are cleared regardless)

**Request body:** None

**Response 200:**
```json
{ "message": "User logged out Successfully" }
```

**Clears cookies:** `accessToken`, `refreshToken`

**Controller:** `logoutUser`

**Notes:**
- Cookies are cleared by setting them to an empty string with an expiry in the past.
- The server has no session store — tokens are stateless JWTs — so "logout" is entirely about clearing the cookies from the browser.
- There is no token blacklist, meaning a stolen token technically remains valid until it naturally expires (15 min for access, 7 days for refresh). For most apps at this scale this is acceptable.

---

### POST `/api/auth/refresh`

**Purpose:** Manually issue a new access token using the refresh token.  
**Auth required:** No (uses the `refreshToken` cookie directly)

**Request body:** None

**Response 200:**
```json
{ "message": "Token refreshed successfully" }
```

**Controller:** `refreshAccessToken`

**Notes:**
- In practice, this route is rarely needed. The global `authMiddleware` already handles silent token refresh on every request automatically.
- **Known bug:** The controller calls `findById(decoded.user_id)` — `findById` is not imported/defined in scope here. Should be `User.findById(decoded.userId)`. This route would throw a runtime error if called.

---

### GET `/api/auth/profile`

**Purpose:** Get the full profile of the currently logged-in user.  
**Auth required:** Yes (`authMiddleware` + `protect`)

**Request body:** None — identity comes from the httpOnly cookie automatically.

**Response 200:**
```json
{
  "_id": "64a3f...",
  "name": "Atharva",
  "username": "atharva",
  "email": "atharva@gmail.com",
  "role": { "name": "seller", "permissions": [...] },
  "bio": "...",
  "avatarUrl": "https://...",
  "stores": ["64b2a..."],
  "twoFactor": { "isVerified": false },
  "paypalMerchantId": null,
  "socialLinks": {}
}
```

**Controller:** `getUserProfile`

**Notes:**
- This is what `AuthContext.fetchUser()` calls on every app load to restore session state.
- `role` is populated (full object, not just ID) so the frontend can check `user.role.name`.
- `avatarUrl` is constructed on the fly: `${BASE_URL}/avatars/${asset.publicId}.${extension}`. It's not stored directly on the user — the user has an `avatar` field that is an ObjectId reference to an `Asset` document.
- The asset route (`/avatars/:publicId.:ext`) is handled separately in `assetRoutes.js`, which fetches the file from Cloudflare R2 and streams it back.

---

### GET `/api/auth/profile/:username`

**Purpose:** Get a public profile page for any user by their username.  
**Auth required:** No

**URL param:** `:username` — the username string (e.g. `/api/auth/profile/atharva`)

**Response 200:**
```json
{
  "name": "Atharva",
  "username": "atharva",
  "avatarUrl": "https://...",
  "bio": "...",
  "socialLinks": {},
  "stores": [{ "name": "My Store", "slug": "my-store", "banner": "..." }],
  "createdAt": "2024-01-01T..."
}
```

**Controller:** `getPublicUserProfile`

**Notes:**
- Only public-safe fields are returned — no email, no payment info, no role, no 2FA status.
- `stores` is populated with `name`, `slug`, and `banner` only. The frontend uses this to render the user's public profile page at `/profile/:username`.

---

### POST `/api/auth/2fa/generate`

**Purpose:** Generate a 2FA secret and return a QR code for the user to scan in an authenticator app.  
**Auth required:** Yes

**Request body:** None

**Response 200:**
```json
{
  "qrCodeUrl": "data:image/png;base64,..."
}
```

**Controller:** `generateTwoFactorSecret`

**Notes:**
- Uses the `speakeasy` library to generate a TOTP secret. The secret is stored temporarily in `user.twoFactor.tempSecret` — not the real `secret` field yet.
- `qrcode` library converts the secret's `otpauth://` URL into a base64 PNG data URL which the frontend renders as a QR code image.
- 2FA is NOT active yet at this point — the user must scan the code and verify it via `/2fa/verify` before it is enabled.

---

### POST `/api/auth/2fa/verify`

**Purpose:** Verify the user scanned the QR code correctly. Activates 2FA on the account.  
**Auth required:** Yes

**Request body:**
```json
{ "token": "123456" }
```

**Response 200:**
```json
{
  "_id": "...",
  "name": "...",
  "email": "...",
  "twoFactor": { "isVerified": true }
}
```

**Controller:** `verifyTwoFactorToken`

**Notes:**
- Uses `speakeasy.totp.verify()` to check the 6-digit code against `user.twoFactor.tempSecret`.
- On success: copies `tempSecret` → `secret`, clears `tempSecret`, sets `isVerified: true`. Now 2FA is permanently active.
- On failure: returns 400. The user must try again from the generate step.

---

### POST `/api/auth/2fa/validate`

**Purpose:** During login, validate the 2FA code and issue auth tokens.  
**Auth required:** No (user is mid-login, not yet authenticated)

**Request body:**
```json
{
  "token": "123456",
  "userId": "64a3f..."
}
```

**Response 200:**
```json
{
  "_id": "...",
  "name": "...",
  "email": "...",
  "role": "..."
}
```

**Sets cookies:** `accessToken` + `refreshToken`

**Controller:** `validateTwoFactorToken`

**Notes:**
- The `userId` comes from the login response that returned `twoFactorRequired: true`.
- Verifies the code against `user.twoFactor.secret` (the permanent one, not the temp one).
- Only after this step does the user get their auth cookies and become fully logged in.

---

### POST `/api/auth/forgot-password`

**Purpose:** Initiate a password reset by generating a reset token (email sending is not yet implemented).  
**Auth required:** No

**Request body:**
```json
{ "email": "atharva@gmail.com" }
```

**Response 200:**
```json
{ "status": "success", "message": "If a user with that email exists, a token has been sent." }
```

**Controller:** `forgotPassword`

**Notes:**
- The response is intentionally vague — it returns the same message whether the email exists or not. This prevents user enumeration (attackers probing which emails are registered).
- Generates a random token with `crypto.randomBytes(32)`, hashes it with SHA-256, and stores the hash in `user.passwordResetToken`. The raw token is what would be emailed; the hash is stored. This way even if the DB is compromised, the raw token isn't exposed.
- **Not fully implemented:** The `sendEmail()` call is commented out. The reset URL is hardcoded to `localhost:3000`. Needs to use `process.env.FRONTEND_URL` and actually send the email via `utils/sendEmail.js`.
- Token expires after 1 hour (`Date.now() + 60 * 60 * 1000`).

---

### PATCH `/api/auth/reset-password/:token`

**Purpose:** Set a new password using a valid reset token.  
**Auth required:** No

**URL param:** `:token` — the raw reset token from the email link

**Request body:**
```json
{ "password": "newpassword123" }
```

**Response 200:**
```json
{ "status": "success", "message": "Password reset successfully." }
```

**Controller:** `resetPassword`

**Notes:**
- Hashes the incoming token with SHA-256 and looks it up in the DB — if it exists and hasn't expired, proceeds.
- After resetting, clears `passwordResetToken` and `passwordResetExpires` from the user document.
- The new password goes through the `pre('save')` hook which hashes it before storage.

---

### PATCH `/api/auth/change-password`

**Purpose:** Change password while logged in (requires knowing the current password).  
**Auth required:** Yes

**Request body:**
```json
{
  "currentPassword": "old123",
  "newPassword": "new456"
}
```

**Response 200:**
```json
{ "message": "Password updated successfully" }
```

**Controller:** `changePassword`

**Notes:**
- Verifies the current password with `user.matchPassword()` before allowing the change.
- Different from reset-password: this is for logged-in users who know their password. Reset is for users who forgot it.

---

### PUT `/api/auth/profile`

**Purpose:** Update the logged-in user's profile fields.  
**Auth required:** Yes

**Request body (all fields optional):**
```json
{
  "name": "Atharva Kale",
  "username": "atharva_k",
  "bio": "3D artist and Roblox dev",
  "email": "new@gmail.com",
  "avatarUrl": "https://...",
  "socialLinks": { "twitter": "https://twitter.com/..." }
}
```

**Response 200:**
```json
{
  "_id": "...", "name": "...", "username": "...",
  "email": "...", "bio": "...", "socialLinks": {},
  "avatarUrl": "...", "role": "..."
}
```

**Controller:** `updateProfile`

**Notes:**
- Each field is checked individually — only fields present in the request body are updated. Sending only `{ "bio": "hello" }` will only change the bio.
- **Known inconsistency:** The user schema stores `avatar` as an ObjectId reference to an `Asset` document, but this function updates `user.avatarUrl` (a plain string field that doesn't exist on the schema). The avatar upload flow uses the Asset model; this update path uses a different field. These two approaches are inconsistent and should be unified.

---

### DELETE `/api/auth/paypal`

**Purpose:** Disconnect a user's connected PayPal account.  
**Auth required:** Yes

**Request body:** None

**Response 200:**
```json
{
  "paypalMerchantId": null,
  "paypalEmail": null
}
```

**Controller:** `disconnectPayPal` (in `authController.js`)

**Notes:**
- Attempts to call PayPal's API to terminate the partner relationship before clearing the DB fields.
- **Duplication issue:** There is also a `disconnectPayPal` function in `paypalController.js` that only clears the DB fields without calling PayPal's API. Two different implementations of the same action exist. The one in `authController.js` is more complete.
- Uses `PAYPAL_CLIENT_ID` as the partner ID when calling PayPal's termination endpoint.

---

*More sections will be added as we deep dive each domain.*
