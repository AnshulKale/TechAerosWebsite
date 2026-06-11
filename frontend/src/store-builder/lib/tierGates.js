/**
 * tierGates.js
 * Single source of truth for which blocks belong to which tier.
 * Mirrors backend/src/controllers/storePageController.js — keep in sync.
 */

export const TIER_ORDER = ['free', 'pro', 'elite'];

export const BLOCK_TIERS = {
  // ── Free ──────────────────────────────────────────────────────────────
  HeroBanner:      'free',
  StoreBio:        'free',
  AnnouncementBar: 'free',
  Heading:         'free',
  RichText:        'free',
  Spacer:          'free',
  Divider:         'free',
  ProductGrid:     'free',
  CTASection:      'free',
  ImageBlock:      'free',
  SocialLinks:     'free',
  // ── Pro ───────────────────────────────────────────────────────────────
  FeaturedProduct: 'pro',
  ProductCarousel: 'pro',
  ImageGallery:    'pro',
  VideoEmbed:      'pro',
  FAQAccordion:    'pro',
  FeatureList:     'pro',
  StatsBar:        'pro',
  ReviewsWall:     'pro',
  ContactCard:     'pro',
  Columns:         'pro',
  AudioPreview:    'pro',
  // ── Elite ─────────────────────────────────────────────────────────────
  CountdownDeal:   'elite',
  DiscordInvite:   'elite',
  NewsletterSignup:'elite',
  TeamShowcase:    'elite',
  Timeline:        'elite',
  BadgeShowcase:   'elite',
  LogoMarquee:     'elite',
  Tabs:            'elite',
  ModelViewer:     'elite',
};

const TIER_ALLOWED = {
  free:  new Set(Object.entries(BLOCK_TIERS).filter(([,t]) => t === 'free').map(([k]) => k)),
  pro:   new Set(Object.entries(BLOCK_TIERS).filter(([,t]) => t === 'free' || t === 'pro').map(([k]) => k)),
  elite: new Set(Object.keys(BLOCK_TIERS)),
};

/** Returns true if a block type is available for the given store tier. */
export function isBlockAllowed(blockType, storeTier) {
  return (TIER_ALLOWED[storeTier] ?? TIER_ALLOWED.free).has(blockType);
}

/** Returns the minimum tier label for a block type, e.g. "pro". */
export function blockRequiredTier(blockType) {
  return BLOCK_TIERS[blockType] ?? 'free';
}

/**
 * Scans a Puck JSON tree and returns block types the current tier doesn't allow.
 * Used pre-publish in both the editor and the backend.
 */
export function findLockedBlocks(puckJson, storeTier) {
  if (!puckJson) return [];
  const allowed = TIER_ALLOWED[storeTier] ?? TIER_ALLOWED.free;
  const types = new Set();

  const walk = (items) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item?.type && !allowed.has(item.type)) types.add(item.type);
    }
  };

  walk(puckJson.content);
  if (puckJson.zones && typeof puckJson.zones === 'object') {
    Object.values(puckJson.zones).forEach(walk);
  }
  return [...types];
}
