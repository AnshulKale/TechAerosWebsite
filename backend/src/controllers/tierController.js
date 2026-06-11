import asyncHandler from 'express-async-handler';
import axios from 'axios';
import Store from '../models/storeModel.js';
import { getPayPalAccessToken } from '../utils/paypalUtils.js';
import { notify } from '../utils/notify.js';
import { effectiveTier } from '../utils/tierUtils.js';

/**
 * Store-builder tier passes.
 *
 * Mirrors the obfuscator credit purchase flow: one-time PayPal orders that
 * grant a tier for a fixed period (month/year). No auto-renewal — users
 * re-purchase, and extensions stack on top of the current expiry.
 */

// Single source of truth for plan pricing. Yearly is billed once at the
// equivalent of the discounted monthly rate (pro $4.99/mo, elite $9.99/mo).
const TIER_PLANS = {
  pro: {
    label: 'Pro',
    monthly: { price: '7.99',   days: 31 },
    yearly:  { price: '59.88',  days: 366 }, // $4.99 × 12
  },
  elite: {
    label: 'Elite',
    monthly: { price: '14.99',  days: 31 },
    yearly:  { price: '119.88', days: 366 }, // $9.99 × 12
  },
};

const getPlan = (tier, period) => TIER_PLANS[tier]?.[period] ?? null;

// ─── 1. GET /api/tiers/plans (public) ─────────────────────────────────────────
export const getTierPlans = asyncHandler(async (req, res) => {
  res.json(TIER_PLANS);
});

// ─── 2. POST /api/tiers/purchase/create ───────────────────────────────────────
// body: { storeId, tier: 'pro'|'elite', period: 'monthly'|'yearly' }
export const createTierOrder = asyncHandler(async (req, res) => {
  const { storeId, tier, period } = req.body;
  const plan = getPlan(tier, period);
  if (!plan) return res.status(400).json({ message: 'Invalid tier or billing period.' });

  const store = await Store.findOne({ _id: storeId, owner: req.user._id });
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  const accessToken = await getPayPalAccessToken();
  const response = await axios.post(
    `${process.env.PAYPAL_API_BASE}/v2/checkout/orders`,
    {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: 'USD', value: plan.price },
        description: `TechAeros Store Builder — ${TIER_PLANS[tier].label} (${period === 'yearly' ? '1 year' : '1 month'})`,
      }],
    },
    { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
  );

  res.json({ paypalOrderId: response.data.id });
});

// ─── 3. POST /api/tiers/purchase/capture ──────────────────────────────────────
// body: { paypalOrderId, storeId, tier, period }
export const captureTierOrder = asyncHandler(async (req, res) => {
  const { paypalOrderId, storeId, tier, period } = req.body;
  if (!paypalOrderId || !storeId) {
    return res.status(400).json({ message: 'paypalOrderId and storeId are required.' });
  }

  const plan = getPlan(tier, period);
  if (!plan) return res.status(400).json({ message: 'Invalid tier or billing period.' });

  const store = await Store.findOne({ _id: storeId, owner: req.user._id });
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  // Capture the payment on PayPal's side
  let captureData;
  try {
    const accessToken = await getPayPalAccessToken();
    const response = await axios.post(
      `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${paypalOrderId}/capture`,
      {},
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    captureData = response.data;
  } catch (err) {
    console.error('[TIERS] PayPal capture failed:', err.response?.data || err.message);
    return res.status(400).json({ message: 'Payment could not be completed. Please try again.' });
  }

  const capture = captureData?.purchase_units?.[0]?.payments?.captures?.[0];
  if (capture?.status !== 'COMPLETED') {
    return res.status(400).json({ message: 'Payment was not approved.' });
  }

  // Verify amount matches — prevents tampered tier/period in the request body
  const capturedAmount = parseFloat(capture?.amount?.value ?? 0);
  const expectedAmount = parseFloat(plan.price);
  if (Math.abs(capturedAmount - expectedAmount) > 0.01) {
    console.error(`[TIERS ALERT] Amount mismatch: expected $${expectedAmount} captured $${capturedAmount} user=${req.user._id}`);
    return res.status(400).json({ message: 'Payment amount mismatch. Please contact support.' });
  }

  // Grant the tier.
  //  • same tier still active → EXTEND from the current expiry (stacking)
  //  • different tier / expired → start fresh from now (no proration)
  const now = new Date();
  const sameTierActive = effectiveTier(store) === tier && store.tierExpiresAt && store.tierExpiresAt > now;
  const base = sameTierActive ? new Date(store.tierExpiresAt) : now;
  store.tier = tier;
  store.tierExpiresAt = new Date(base.getTime() + plan.days * 24 * 60 * 60 * 1000);
  await store.save();

  console.log(`[TIERS] User ${req.user._id} bought ${tier}/${period} for store ${store._id} — expires ${store.tierExpiresAt.toISOString()}`);

  await notify(
    req.user._id,
    `${TIER_PLANS[tier].label} plan activated for "${store.name}" — valid until ${store.tierExpiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}. 🎉`,
    `/store/${store.slug}/edit`
  );

  res.json({
    message: 'Tier activated.',
    tier: store.tier,
    tierExpiresAt: store.tierExpiresAt,
  });
});
