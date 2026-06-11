'use client';
/**
 * config.jsx — builds the Puck Config object.
 *
 * ALL blocks are registered regardless of store tier — the palette shows them
 * all. Locked blocks (above the store's tier) render with a lock overlay on
 * the canvas; actual publish enforcement lives in the backend + EditorClient.
 *
 * Every block follows the same shape:
 *   • `variant` select at the top (when the block has variants)
 *   • grouped fields (Content / Layout / Items / Style) — see fields/Group.jsx
 *   • slots for nested content (Columns, Tabs)
 */
import { BLOCK_TIERS, isBlockAllowed } from './lib/tierGates';
import { Lock } from 'lucide-react';
import { group, color, txt, sel } from './fields/Group';
import { resolveBackground } from './shared/SectionWrapper';
import ResizeFrame from './editor/ResizeFrame';

// Page-level field group (root config — shown when nothing is selected)
const rootGroup = group('Page', {
  bgColor: color('Background'),
  bgImage: txt('Background image', { def: '', placeholder: 'https://… image URL' }),
  bgFit: sel('Image fit', [
    { value: 'cover',   label: 'Cover (single image, scaled)' },
    { value: 'contain', label: 'Contain (fit inside)' },
    { value: 'repeat',  label: 'Repeat (tile pattern)' },
  ], { def: 'repeat', showIf: v => !!v.bgImage, help: 'Tall pages: use Repeat with a tileable texture — one photo can\'t stretch the whole page' }),
  textColor: color('Text color'),
});

import HeroBanner       from './blocks/HeroBanner';
import StoreBio         from './blocks/StoreBio';
import AnnouncementBar  from './blocks/AnnouncementBar';
import Heading          from './blocks/Heading';
import RichText         from './blocks/RichText';
import Spacer           from './blocks/Spacer';
import Divider          from './blocks/Divider';
import ProductGrid      from './blocks/ProductGrid';
import CTASection       from './blocks/CTASection';
import ImageBlock       from './blocks/ImageBlock';
import SocialLinks      from './blocks/SocialLinks';
import FeaturedProduct  from './blocks/FeaturedProduct';
import ProductCarousel  from './blocks/ProductCarousel';
import ImageGallery     from './blocks/ImageGallery';
import VideoEmbed       from './blocks/VideoEmbed';
import FAQAccordion     from './blocks/FAQAccordion';
import FeatureList      from './blocks/FeatureList';
import StatsBar         from './blocks/StatsBar';
import ReviewsWall      from './blocks/ReviewsWall';
import ContactCard      from './blocks/ContactCard';
import Columns          from './blocks/Columns';
import AudioPreview     from './blocks/AudioPreview';
import CountdownDeal    from './blocks/CountdownDeal';
import DiscordInvite    from './blocks/DiscordInvite';
import NewsletterSignup from './blocks/NewsletterSignup';
import TeamShowcase     from './blocks/TeamShowcase';
import Timeline         from './blocks/Timeline';
import BadgeShowcase    from './blocks/BadgeShowcase';
import LogoMarquee      from './blocks/LogoMarquee';
import Tabs             from './blocks/Tabs';
import ModelViewer      from './blocks/ModelViewer';

const BLOCKS = {
  HeroBanner, StoreBio, AnnouncementBar, Heading, RichText, Spacer, Divider,
  ProductGrid, CTASection, ImageBlock, SocialLinks,
  FeaturedProduct, ProductCarousel, ImageGallery, VideoEmbed, FAQAccordion,
  FeatureList, StatsBar, ReviewsWall, ContactCard, Columns, AudioPreview,
  CountdownDeal, DiscordInvite, NewsletterSignup, TeamShowcase, Timeline,
  BadgeShowcase, LogoMarquee, Tabs, ModelViewer,
};

/**
 * Wraps a block render function with a lock overlay when the block is out of
 * tier. The block content still renders beneath the overlay so sellers can
 * see the value before upgrading.
 */
function withLockOverlay(Component, blockType, storeTier) {
  const locked = !isBlockAllowed(blockType, storeTier);
  if (!locked) return Component;

  const requiredTier = BLOCK_TIERS[blockType] ?? 'free';
  const label = requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1);

  return function LockedBlock(props) {
    return (
      <div className="relative">
        <Component {...props} />
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2
                        bg-black/60 backdrop-blur-[2px] pointer-events-none rounded">
          <div className="flex items-center gap-1.5 bg-background/90 text-foreground
                          rounded-full px-3 py-1.5 shadow-lg text-xs font-semibold">
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            <span>{label} plan required</span>
          </div>
          <p className="text-[11px] text-white/70 max-w-[200px] text-center leading-snug">
            Place it freely — upgrade to publish.
          </p>
        </div>
      </div>
    );
  };
}

/**
 * buildConfig({ storeTier })
 * Call once per editor session with the store's current tier.
 */
export function buildConfig({ storeTier = 'free' } = {}) {
  const components = {};
  for (const [type, block] of Object.entries(BLOCKS)) {
    const Locked = withLockOverlay(block.render, type, storeTier);

    // Resize handles only make sense for blocks with a style group; which
    // handles show depends on what that group controls.
    const styleDefaults = block.defaultProps?.style;
    const hasMaxWidth = !!styleDefaults && 'maxWidth' in styleDefaults;
    const hasPadding  = !!styleDefaults && 'padding' in styleDefaults;

    const render = (styleDefaults)
      ? function ResizableBlock(props) {
          if (!props.puck?.isEditing) return <Locked {...props} />;
          return (
            <ResizeFrame id={props.id} hasMaxWidth={hasMaxWidth} hasPadding={hasPadding}>
              <Locked {...props} />
            </ResizeFrame>
          );
        }
      : Locked;

    components[type] = { ...block, render };
  }

  return {
    components,
    // Page-level settings (selected when nothing on the canvas is selected)
    root: {
      label: 'Page',
      fields: {
        page: rootGroup,
      },
      defaultProps: {
        page: { bgColor: 'transparent', bgImage: '', bgFit: 'repeat', textColor: '' },
      },
      render: ({ children, page }) => {
        const p = page ?? {};
        return (
          <div style={{
            minHeight: '100%',
            color: p.textColor && p.textColor !== 'transparent' ? p.textColor : undefined,
            ...resolveBackground(p),
          }}>
            {children}
          </div>
        );
      },
    },
  };
}
