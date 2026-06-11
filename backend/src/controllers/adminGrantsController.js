import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';
import Store from '../models/storeModel.js';
import ObfuscationCredit from '../models/ObfuscationCredit.js';
import { notify } from '../utils/notify.js';
import { effectiveTier } from '../utils/tierUtils.js';

/**
 * Admin grants — give users store tiers, obfuscator credits, and (in future)
 * any other entitlement, without payment. Powers the /admin/grants page.
 */

// ─── 1. GET /api/admin/grants/lookup?q=… ──────────────────────────────────────
// Find a user by username/email and return everything grantable about them.
export const lookupUserGrants = asyncHandler(async (req, res) => {
  const q = req.query.q?.trim();
  if (!q) return res.status(400).json({ message: 'Search query is required.' });

  const user = await User.findOne({
    $or: [
      { username: { $regex: `^${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
      { email:    { $regex: `^${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
    ],
  }).select('username email createdAt');

  if (!user) return res.status(404).json({ message: 'No user matches that username or email.' });

  const [stores, credits] = await Promise.all([
    Store.find({ owner: user._id }).select('name slug tier tierExpiresAt'),
    ObfuscationCredit.findOne({ user: user._id }),
  ]);

  res.json({
    user,
    stores: stores.map(s => ({
      _id: s._id,
      name: s.name,
      slug: s.slug,
      tier: s.tier,
      effectiveTier: effectiveTier(s),
      tierExpiresAt: s.tierExpiresAt,
    })),
    obfuscatorCredits: { tier1: credits?.tier1 ?? 0, tier2: credits?.tier2 ?? 0 },
  });
});

// ─── 2. PATCH /api/admin/grants/store-tier ────────────────────────────────────
// body: { storeId, tier: 'free'|'pro'|'elite', months?: number }
// months omitted/0 → permanent grant (no expiry). tier 'free' clears everything.
export const grantStoreTier = asyncHandler(async (req, res) => {
  const { storeId, tier, months } = req.body;
  if (!['free', 'pro', 'elite'].includes(tier)) {
    return res.status(400).json({ message: 'Invalid tier.' });
  }

  const store = await Store.findById(storeId);
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  store.tier = tier;
  store.tierExpiresAt = (tier === 'free' || !months || months <= 0)
    ? null
    : new Date(Date.now() + months * 31 * 24 * 60 * 60 * 1000);
  await store.save();

  console.log(`[ADMIN GRANT] ${req.user.username ?? req.user._id} set store ${store._id} to ${tier}${store.tierExpiresAt ? ` until ${store.tierExpiresAt.toISOString()}` : ' (permanent)'}`);

  if (tier !== 'free') {
    await notify(
      store.owner,
      `Your store "${store.name}" was upgraded to the ${tier.charAt(0).toUpperCase() + tier.slice(1)} plan${store.tierExpiresAt ? ` until ${store.tierExpiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}` : ''}. 🎉`,
      `/store/${store.slug}/edit`
    );
  }

  res.json({ ok: true, tier: store.tier, tierExpiresAt: store.tierExpiresAt });
});

// ─── 3. POST /api/admin/grants/obfuscator-credits ─────────────────────────────
// body: { userId, tier1?: number, tier2?: number }  (can be negative to revoke)
export const grantObfuscatorCredits = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  const tier1 = parseInt(req.body.tier1, 10) || 0;
  const tier2 = parseInt(req.body.tier2, 10) || 0;
  if (!userId || (tier1 === 0 && tier2 === 0)) {
    return res.status(400).json({ message: 'userId and a non-zero credit amount are required.' });
  }

  const user = await User.findById(userId).select('username');
  if (!user) return res.status(404).json({ message: 'User not found.' });

  const updated = await ObfuscationCredit.findOneAndUpdate(
    { user: userId },
    { $inc: { tier1, tier2 } },
    { new: true, upsert: true }
  );

  // Clamp negatives (revokes can't go below zero)
  if (updated.tier1 < 0 || updated.tier2 < 0) {
    updated.tier1 = Math.max(0, updated.tier1);
    updated.tier2 = Math.max(0, updated.tier2);
    await updated.save();
  }

  console.log(`[ADMIN GRANT] ${req.user.username ?? req.user._id} adjusted credits for ${user.username}: tier1 ${tier1 >= 0 ? '+' : ''}${tier1}, tier2 ${tier2 >= 0 ? '+' : ''}${tier2}`);

  if (tier1 > 0 || tier2 > 0) {
    const parts = [];
    if (tier1 > 0) parts.push(`${tier1} Tier 1`);
    if (tier2 > 0) parts.push(`${tier2} Tier 2`);
    await notify(userId, `You received ${parts.join(' and ')} obfuscator credit${tier1 + tier2 > 1 ? 's' : ''}. 🎁`, '/obfuscator');
  }

  res.json({ ok: true, tier1: updated.tier1, tier2: updated.tier2 });
});
