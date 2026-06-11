import asyncHandler from 'express-async-handler';
import Store from '../models/storeModel.js';
import { effectiveTier, applyTierExpiry } from '../utils/tierUtils.js';

// The complete block→tier registry, mirroring the frontend tierGates.
// The publish endpoint validates against this so the frontend can't be bypassed.
const TIER_BLOCKS = {
  free: new Set([
    'HeroBanner', 'StoreBio', 'AnnouncementBar', 'Heading', 'RichText',
    'Spacer', 'Divider', 'ProductGrid', 'CTASection', 'ImageBlock', 'SocialLinks',
  ]),
  pro: new Set([
    'HeroBanner', 'StoreBio', 'AnnouncementBar', 'Heading', 'RichText',
    'Spacer', 'Divider', 'ProductGrid', 'CTASection', 'ImageBlock', 'SocialLinks',
    'FeaturedProduct', 'ProductCarousel', 'ImageGallery', 'VideoEmbed',
    'FAQAccordion', 'FeatureList', 'StatsBar', 'ReviewsWall', 'ContactCard',
    'Columns', 'AudioPreview',
  ]),
  elite: new Set([
    'HeroBanner', 'StoreBio', 'AnnouncementBar', 'Heading', 'RichText',
    'Spacer', 'Divider', 'ProductGrid', 'CTASection', 'ImageBlock', 'SocialLinks',
    'FeaturedProduct', 'ProductCarousel', 'ImageGallery', 'VideoEmbed',
    'FAQAccordion', 'FeatureList', 'StatsBar', 'ReviewsWall', 'ContactCard',
    'Columns', 'AudioPreview',
    'CountdownDeal', 'DiscordInvite', 'NewsletterSignup', 'TeamShowcase',
    'Timeline', 'BadgeShowcase', 'LogoMarquee', 'Tabs', 'ModelViewer',
  ]),
};

// Collect all block type names from a Puck JSON tree.
// Handles BOTH data models:
//   • legacy (Puck ≤0.18): nested blocks live in a global `zones` map
//   • slots  (Puck ≥0.19): nested blocks live INSIDE the parent's props as
//     arrays of { type, props } (e.g. Columns col0…col3, Tabs tab0…tab4)
// The slot walk is recursive with a depth cap as a safety valve against
// maliciously deep payloads.
const looksLikeComponentArray = (val) =>
  Array.isArray(val) && val.length > 0 &&
  val.every(x => x && typeof x === 'object' && typeof x.type === 'string' && typeof x.props === 'object');

const collectBlockTypes = (puckJson) => {
  if (!puckJson || typeof puckJson !== 'object') return [];
  const types = [];

  const walkItems = (items, depth = 0) => {
    if (!Array.isArray(items) || depth > 8) return;
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      if (item.type) types.push(item.type);
      // Recurse into slot props
      if (item.props && typeof item.props === 'object') {
        for (const val of Object.values(item.props)) {
          if (looksLikeComponentArray(val)) walkItems(val, depth + 1);
        }
      }
    }
  };

  walkItems(puckJson.content);
  // Legacy zones map
  if (puckJson.zones && typeof puckJson.zones === 'object') {
    for (const zone of Object.values(puckJson.zones)) {
      walkItems(zone);
    }
  }
  return types;
};

/** GET /api/stores/:id/page/draft
 *  Returns the current draft JSON to the editor. Owner-only.
 */
export const getDraft = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  res.json({
    tier: effectiveTier(await applyTierExpiry(store)),
    pageDraftJson: store.pageDraftJson ?? null,
  });
});

/** PATCH /api/stores/:id/page/draft
 *  Auto-save or manual save of the draft. Accepts { pageDraftJson }.
 *  Always succeeds — no tier validation here (that only blocks publish).
 */
export const saveDraft = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  const { pageDraftJson } = req.body;
  if (pageDraftJson === undefined) {
    return res.status(400).json({ message: 'pageDraftJson is required.' });
  }

  store.pageDraftJson = pageDraftJson;
  await store.save();

  // Warn the client if there are out-of-tier blocks (soft — doesn't block save).
  const usedTypes = collectBlockTypes(pageDraftJson);
  const allowed = TIER_BLOCKS[effectiveTier(store)] ?? TIER_BLOCKS.free;
  const lockedBlocks = [...new Set(usedTypes.filter(t => !allowed.has(t)))];

  res.json({ ok: true, lockedBlocks });
});

/** POST /api/stores/:id/page/publish
 *  Copies pageDraftJson → pagePublishedJson. Hard-blocks if locked blocks present.
 */
export const publishPage = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  if (!store.pageDraftJson) {
    return res.status(400).json({ message: 'No draft to publish.' });
  }

  const usedTypes = collectBlockTypes(store.pageDraftJson);
  const allowed = TIER_BLOCKS[effectiveTier(store)] ?? TIER_BLOCKS.free;
  const lockedBlocks = [...new Set(usedTypes.filter(t => !allowed.has(t)))];

  if (lockedBlocks.length > 0) {
    return res.status(403).json({
      message: 'Your layout contains blocks that require a higher tier.',
      lockedBlocks,
    });
  }

  store.pagePublishedJson = store.pageDraftJson;
  await store.save();

  res.json({ ok: true });
});

/** DELETE /api/stores/:id/page
 *  Wipes both draft and published JSON, reverting to the default store layout.
 */
export const resetPage = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ _id: req.params.id, owner: req.user._id });
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  store.pageDraftJson = null;
  store.pagePublishedJson = null;
  await store.save();

  res.json({ ok: true });
});

/** GET /api/stores/:slug/page/published
 *  Public — returns the live published JSON for the store page renderer.
 *  Also returns the store tier so the frontend can filter the config.
 */
export const getPublished = asyncHandler(async (req, res) => {
  const store = await Store.findOne({ slug: req.params.slug }).select('pagePublishedJson tier tierExpiresAt pageDraftJson');
  if (!store) return res.status(404).json({ message: 'Store not found.' });

  res.json({
    tier: effectiveTier(store),
    pagePublishedJson: store.pagePublishedJson ?? null,
    // Draft only exposed here for owner preview — frontend filters by cookie auth separately
    pageDraftJson: store.pageDraftJson ?? null,
  });
});
