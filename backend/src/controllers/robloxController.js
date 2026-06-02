import asyncHandler from 'express-async-handler';
import axios from 'axios';
import User from '../models/userModel.js';
import RobloxLinkHistory from '../models/robloxLinkHistoryModel.js';

// ─── Roblox API base URLs ───────────────────────────────────────────────────
const ROBLOX_USERS   = 'https://users.roblox.com/v1';
const ROBLOX_THUMBS  = 'https://thumbnails.roblox.com/v1';

// ─── Verification code word list ────────────────────────────────────────────
// ~180 common English words — no digits, no slang, no Roblox-filtered terms.
// generateCode() picks 7 at random → ~180^7 ≈ 2.2 trillion combinations.
const WORDS = [
  'hollow', 'spark', 'cobalt', 'river', 'forge', 'dawn', 'maple', 'stone',
  'ember', 'silver', 'birch', 'cliff', 'bloom', 'cedar', 'frost', 'glade',
  'haven', 'ivory', 'jade', 'kelp', 'lantern', 'moss', 'nebula', 'orbit',
  'pine', 'quartz', 'ridge', 'sage', 'tide', 'umber', 'vale', 'willow',
  'amber', 'basin', 'crane', 'dusk', 'elder', 'fern', 'grove', 'haze',
  'inlet', 'jasper', 'kite', 'lunar', 'mist', 'north', 'opal', 'prism',
  'quiet', 'raven', 'shore', 'thorn', 'urn', 'veil', 'wave', 'zenith',
  'anchor', 'branch', 'coral', 'drift', 'echo', 'flint', 'gravel', 'heath',
  'iron', 'juniper', 'knoll', 'larch', 'marsh', 'nave', 'outcrop', 'pebble',
  'quarry', 'rust', 'slate', 'timber', 'uplift', 'verdant', 'wren', 'yew',
  'alder', 'bluff', 'cove', 'delta', 'escarp', 'fen', 'gorge', 'hollow',
  'islet', 'jetty', 'lagoon', 'meadow', 'narrows', 'oxbow', 'plateau', 'reef',
  'shoal', 'talon', 'upland', 'viridian', 'weald', 'xeris', 'yonder', 'zeal',
  'apex', 'bark', 'canopy', 'dune', 'epoch', 'flare', 'gulf', 'heron',
  'icicle', 'kestrel', 'loch', 'mantle', 'nook', 'obsidian', 'pinnacle',
  'quartzite', 'runnel', 'summit', 'tundra', 'uplander', 'vault', 'windfall',
  'cobble', 'drift', 'elder', 'fiord', 'granite', 'hillock', 'isthmus',
  'junco', 'karst', 'levee', 'morass', 'nunatak', 'oasis', 'polder',
  'ravine', 'scree', 'tarn', 'upwelling', 'vernal', 'wadi', 'zephyr',
  'aloft', 'barrow', 'cirque', 'draw', 'esker', 'fjord', 'graben',
  'hammada', 'inselberg', 'kopje', 'loess', 'maar', 'peat', 'rill',
  'sinter', 'tor', 'uvala', 'ventifact', 'wold', 'yarr', 'zinnia',
];

// Pick `count` unique words at random from WORDS and join them with spaces.
// Format: "techaeros word1 word2 word3 word4 word5 word6 word7"
function generateCode(count = 7) {
  const pool = [...WORDS];
  const picked = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return `techaeros ${picked.join(' ')}`;
}

// ─── Roblox API helpers ──────────────────────────────────────────────────────

async function getRobloxUserByUsername(username) {
  const { data } = await axios.post(`${ROBLOX_USERS}/usernames/users`, {
    usernames: [username],
    excludeBannedUsers: true,
  });
  const found = data?.data?.[0];
  if (!found) return null;
  return { id: String(found.id), username: found.name, displayName: found.displayName };
}

async function getRobloxBio(robloxId) {
  const { data } = await axios.get(`${ROBLOX_USERS}/users/${robloxId}`);
  return data?.description ?? '';
}

async function fetchRobloxAvatarUrl(robloxId) {
  try {
    const { data } = await axios.get(`${ROBLOX_THUMBS}/users/avatar-headshot`, {
      params: { userIds: robloxId, size: '150x150', format: 'Png', isCircular: false },
    });
    return data?.data?.[0]?.imageUrl ?? null;
  } catch {
    return null; // Non-critical — don't crash the flow
  }
}

// ─── Controllers ─────────────────────────────────────────────────────────────

/**
 * POST /api/roblox/start
 * Step 1: user provides their Roblox username.
 * We look it up, enforce 1-account-per-Roblox-ID, generate a code, and return it.
 */
export const startVerification = asyncHandler(async (req, res) => {
  const { robloxUsername } = req.body;
  if (!robloxUsername?.trim()) {
    return res.status(400).json({ message: 'robloxUsername is required.' });
  }

  // ── 1. Resolve Roblox username → numeric ID ──
  let robloxUser;
  try {
    robloxUser = await getRobloxUserByUsername(robloxUsername.trim());
  } catch {
    return res.status(502).json({ message: 'Could not reach Roblox. Please try again shortly.' });
  }
  if (!robloxUser) {
    return res.status(404).json({ message: 'Roblox account not found. Check the username and try again.' });
  }

  // ── 2. Enforce 1:1 — is this Roblox ID already verified with another account? ──
  const conflict = await User.findOne({
    'roblox.robloxId': robloxUser.id,
    'roblox.isVerified': true,
    _id: { $ne: req.user._id },
  }).lean();

  if (conflict) {
    return res.status(409).json({
      message:
        'This Roblox account is already linked to another TechAeros account. ' +
        'Each Roblox account may only be linked to one TechAeros account. ' +
        'If you believe this is an error, please contact support.',
    });
  }

  // ── 3. Generate code + expiry ──
  const code    = generateCode();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

  // ── 4. Cache avatar (non-critical) ──
  const avatarUrl = await fetchRobloxAvatarUrl(robloxUser.id);

  // ── 5. Persist pending state ──
  await User.findByIdAndUpdate(req.user._id, {
    'roblox.robloxId':                 robloxUser.id,
    'roblox.pendingUsername':          robloxUser.username,
    'roblox.verificationCode':         code,
    'roblox.verificationCodeExpires':  expires,
    ...(avatarUrl ? { 'roblox.avatarUrl': avatarUrl } : {}),
  });

  res.json({
    robloxId:         robloxUser.id,
    robloxUsername:   robloxUser.username,
    avatarUrl,
    verificationCode: code,
    expiresAt:        expires,
  });
});

/**
 * POST /api/roblox/confirm
 * Step 2: user says they've pasted the code. We fetch their Roblox bio and check.
 */
export const confirmVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'User not found.' });

  if (user.roblox?.isVerified) {
    return res.status(400).json({ message: 'Your Roblox account is already verified.' });
  }

  const { robloxId, verificationCode, verificationCodeExpires, pendingUsername } = user.roblox ?? {};

  if (!robloxId || !verificationCode) {
    return res.status(400).json({ message: 'No pending verification found. Please start the verification process first.' });
  }

  if (verificationCodeExpires && new Date() > verificationCodeExpires) {
    return res.status(400).json({
      message: 'This verification code has expired (10-minute limit). Please generate a new code and try again.',
    });
  }

  // ── Fetch bio from Roblox ──
  let bio;
  try {
    bio = await getRobloxBio(robloxId);
  } catch {
    return res.status(502).json({ message: 'Could not reach Roblox right now. Please try again in a moment.' });
  }

  if (!bio.includes(verificationCode)) {
    return res.status(400).json({
      message: `Verification code not found in your Roblox bio. Make sure your bio contains exactly: "${verificationCode}"`,
    });
  }

  // ── Mark verified ──
  await User.findByIdAndUpdate(req.user._id, {
    'roblox.username':                pendingUsername,
    'roblox.isVerified':              true,
    'roblox.verifiedAt':              new Date(),
    'roblox.verificationCode':        null,
    'roblox.verificationCodeExpires': null,
    'roblox.pendingUsername':         null,
  });

  // ── Audit log ──
  await RobloxLinkHistory.create({
    robloxId,
    robloxUsername: pendingUsername,
    userId: user._id,
    action: 'linked',
  });

  res.json({ message: 'Roblox account verified successfully!', robloxUsername: pendingUsername });
});

/**
 * POST /api/roblox/regenerate
 * Generates a fresh code for an in-progress verification.
 * Old code is immediately invalidated.
 */
export const regenerateCode = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'User not found.' });

  if (user.roblox?.isVerified) {
    return res.status(400).json({ message: 'Already verified — no code to regenerate.' });
  }
  if (!user.roblox?.robloxId) {
    return res.status(400).json({ message: 'Start verification first.' });
  }

  const code    = generateCode();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

  await User.findByIdAndUpdate(req.user._id, {
    'roblox.verificationCode':        code,
    'roblox.verificationCodeExpires': expires,
  });

  res.json({ verificationCode: code, expiresAt: expires });
});

/**
 * DELETE /api/roblox/unlink
 * Removes the Roblox link from the TechAeros account.
 * The history record is kept permanently for anti-scam purposes.
 */
export const unlinkRoblox = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'User not found.' });

  if (!user.roblox?.isVerified) {
    return res.status(400).json({ message: 'No verified Roblox account is linked to this account.' });
  }

  // Audit before clearing
  await RobloxLinkHistory.create({
    robloxId:       user.roblox.robloxId,
    robloxUsername: user.roblox.username,
    userId:         user._id,
    action:         'unlinked',
  });

  await User.findByIdAndUpdate(req.user._id, {
    roblox: { isVerified: false },
  });

  res.json({ message: 'Roblox account unlinked successfully.' });
});
