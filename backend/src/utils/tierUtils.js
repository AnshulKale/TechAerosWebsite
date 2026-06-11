/**
 * tierUtils.js — store tier expiry helpers.
 *
 * Tiers are sold as TIME PASSES (one-time PayPal payments for 1 month or
 * 1 year), so a store's paid tier only counts while tierExpiresAt is in the
 * future. `effectiveTier` is the single source of truth — use it everywhere
 * a tier check happens instead of reading store.tier directly.
 */

/** The tier that should actually be honoured right now. */
export const effectiveTier = (store) => {
  if (!store) return 'free';
  if (store.tier === 'free') return 'free';
  // No expiry set = permanent grant (admin) — honour it.
  if (!store.tierExpiresAt) return store.tier;
  return new Date(store.tierExpiresAt) > new Date() ? store.tier : 'free';
};

/**
 * Lazily persist an expired tier back to 'free' so the DB doesn't keep stale
 * paid tiers around. Safe to call on every read — only writes when expired.
 */
export const applyTierExpiry = async (store) => {
  if (!store) return store;
  if (store.tier !== 'free' && store.tierExpiresAt && new Date(store.tierExpiresAt) <= new Date()) {
    store.tier = 'free';
    store.tierExpiresAt = null;
    try { await store.save(); } catch { /* read paths may have lean docs */ }
  }
  return store;
};
