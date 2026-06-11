'use client';
/**
 * BlocksPanel — custom "Blocks" plugin panel for the Puck plugin rail.
 *
 * Replaces Puck's default component drawer with a Figma-style asset list:
 *   • search box with instant filtering
 *   • collapsible categories
 *   • compact 28px rows (icon + label + tier badge)
 *   • drag to canvas (Drawer.Item) OR click the + to append to the page
 *
 * Tier badges show which plan a block needs; locked blocks stay draggable
 * (publish is blocked elsewhere) but are visually muted.
 */
import { useMemo, useState, useContext, createContext } from 'react';
import { Drawer, useGetPuck } from '@puckeditor/core';
import {
  Search, Plus, ChevronRight,
  LayoutGrid, FileText, ShoppingBag, Sparkles,
  Heading1, Type, Image as ImageIcon, Minus, MoveVertical, Megaphone,
  Columns3, User, Link2, MousePointerClick, Grid3x3, Star, GalleryHorizontal,
  Images, Play, Music, Box, MessageCircleQuestion, ListChecks, BarChart3,
  MessagesSquare, Mail, Timer, Users, GitBranch, Award, GalleryThumbnails,
  Folders, AtSign, PanelTop,
} from 'lucide-react';
import { BLOCK_TIERS, isBlockAllowed } from '../lib/tierGates';

export const StoreTierCtx = createContext('free');

const TIER_BADGE = {
  pro:   { label: 'PRO',   bg: 'rgba(40,153,249,0.16)',  fg: '#5db1fa' },
  elite: { label: 'ELITE', bg: 'rgba(245,158,11,0.16)',  fg: '#f5b14b' },
};

const CATEGORIES = [
  {
    id: 'layout', label: 'Layout', Icon: LayoutGrid,
    blocks: [
      { name: 'Columns',         label: 'Columns',          Icon: Columns3 },
      { name: 'Spacer',          label: 'Spacer',           Icon: MoveVertical },
      { name: 'Divider',         label: 'Divider',          Icon: Minus },
      { name: 'Tabs',            label: 'Tabs',             Icon: PanelTop },
      { name: 'AnnouncementBar', label: 'Announcement Bar', Icon: Megaphone },
    ],
  },
  {
    id: 'content', label: 'Content', Icon: FileText,
    blocks: [
      { name: 'HeroBanner',  label: 'Hero Banner',  Icon: GalleryHorizontal },
      { name: 'StoreBio',    label: 'Store Bio',    Icon: User },
      { name: 'Heading',     label: 'Heading',      Icon: Heading1 },
      { name: 'RichText',    label: 'Rich Text',    Icon: Type },
      { name: 'ImageBlock',  label: 'Image',        Icon: ImageIcon },
      { name: 'ImageGallery',label: 'Image Gallery',Icon: Images },
      { name: 'VideoEmbed',  label: 'Video Embed',  Icon: Play },
      { name: 'CTASection',  label: 'CTA Section',  Icon: MousePointerClick },
      { name: 'SocialLinks', label: 'Social Links', Icon: Link2 },
    ],
  },
  {
    id: 'commerce', label: 'Commerce', Icon: ShoppingBag,
    blocks: [
      { name: 'ProductGrid',     label: 'Product Grid',     Icon: Grid3x3 },
      { name: 'FeaturedProduct', label: 'Featured Product', Icon: Star },
      { name: 'ProductCarousel', label: 'Product Carousel', Icon: GalleryThumbnails },
      { name: 'AudioPreview',    label: 'Audio Preview',    Icon: Music },
      { name: 'ModelViewer',     label: '3D Model Viewer',  Icon: Box },
      { name: 'CountdownDeal',   label: 'Countdown Deal',   Icon: Timer },
    ],
  },
  {
    id: 'social', label: 'Social proof', Icon: Sparkles,
    blocks: [
      { name: 'ReviewsWall',   label: 'Reviews Wall',   Icon: MessagesSquare },
      { name: 'StatsBar',      label: 'Stats Bar',      Icon: BarChart3 },
      { name: 'BadgeShowcase', label: 'Badge Showcase', Icon: Award },
      { name: 'LogoMarquee',   label: 'Logo Marquee',   Icon: Folders },
      { name: 'FeatureList',   label: 'Feature List',   Icon: ListChecks },
      { name: 'FAQAccordion',  label: 'FAQ Accordion',  Icon: MessageCircleQuestion },
      { name: 'Timeline',      label: 'Timeline',       Icon: GitBranch },
      { name: 'TeamShowcase',  label: 'Team Showcase',  Icon: Users },
    ],
  },
  {
    id: 'engage', label: 'Engagement', Icon: AtSign,
    blocks: [
      { name: 'DiscordInvite',    label: 'Discord Invite',    Icon: MessagesSquare },
      { name: 'NewsletterSignup', label: 'Newsletter Signup', Icon: Mail },
      { name: 'ContactCard',      label: 'Contact Card',      Icon: AtSign },
    ],
  },
];

function BlockRow({ name, label, Icon, locked, tier, onAdd }) {
  const badge = TIER_BADGE[tier];
  return (
    <div className="tab-row" style={{ opacity: locked ? 0.55 : 1 }}>
      <Icon size={13} strokeWidth={1.8} style={{ color: 'hsl(var(--muted-foreground))', flexShrink: 0 }} />
      <span className="tab-row-label">{label}</span>
      {badge && (
        <span style={{
          fontSize: 8, fontWeight: 700, letterSpacing: '0.05em',
          padding: '1.5px 4px', borderRadius: 4,
          background: badge.bg, color: badge.fg, flexShrink: 0,
        }}>
          {badge.label}
        </span>
      )}
      <button
        type="button"
        className="tab-row-add"
        title={`Add ${label} to page`}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); onAdd(name); }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <Plus size={11} strokeWidth={2.4} />
      </button>
    </div>
  );
}

export default function BlocksPanel() {
  const storeTier = useContext(StoreTierCtx);
  const getPuck = useGetPuck();
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState({}); // categoryId → true when collapsed

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => (
    CATEGORIES.map(cat => ({
      ...cat,
      blocks: cat.blocks.filter(b => !q || b.label.toLowerCase().includes(q) || b.name.toLowerCase().includes(q)),
    })).filter(cat => cat.blocks.length > 0)
  ), [q]);

  /** Append a block at the end of the root content. */
  const handleAdd = (componentType) => {
    const { appState, dispatch } = getPuck();
    dispatch({
      type: 'insert',
      componentType,
      destinationZone: 'root:default-zone',
      destinationIndex: appState.data.content?.length ?? 0,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <style>{`
        .tab-row {
          display: flex; align-items: center; gap: 7px;
          height: 28px; padding: 0 8px 0 10px;
          border-radius: 6px; cursor: grab; user-select: none;
          transition: background .1s;
        }
        .tab-row:hover { background: hsl(var(--accent)); }
        .tab-row:active { cursor: grabbing; }
        .tab-row-label {
          flex: 1; min-width: 0; font-size: 11.5px; font-weight: 450;
          color: hsl(var(--foreground) / 0.88);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .tab-row-add {
          display: none; align-items: center; justify-content: center;
          width: 18px; height: 18px; border-radius: 5px; border: none;
          background: hsl(var(--primary) / 0.15); color: hsl(var(--primary));
          cursor: pointer; flex-shrink: 0;
        }
        .tab-row:hover .tab-row-add { display: flex; }
        .tab-row-add:hover { background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); }
        .tab-cat-btn {
          display: flex; align-items: center; gap: 5px; width: 100%;
          padding: 7px 6px 5px; background: none; border: none; cursor: pointer;
          user-select: none;
        }
        .tab-cat-btn span {
          font-size: 9.5px; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; color: hsl(var(--muted-foreground));
        }
        .tab-search {
          display: flex; align-items: center; gap: 6px;
          margin: 10px 10px 6px; padding: 0 8px; height: 26px;
          background: hsl(var(--input)); border: 1px solid hsl(var(--border));
          border-radius: 7px;
        }
        .tab-search input {
          flex: 1; min-width: 0; background: none; border: none; outline: none;
          font-size: 11.5px; color: hsl(var(--foreground));
        }
        .tab-search:focus-within {
          border-color: hsl(var(--primary));
          box-shadow: 0 0 0 1px hsl(var(--primary) / 0.35);
        }
      `}</style>

      {/* Search */}
      <div className="tab-search">
        <Search size={12} style={{ color: 'hsl(var(--muted-foreground))', flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Search blocks…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      {/* One Drawer wraps every item so the whole panel is a drag source */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '2px 6px 16px' }}>
        <Drawer>
          {filtered.map(({ id, label, Icon: CatIcon, blocks }) => {
            const isClosed = !q && closed[id];
            return (
              <div key={id}>
                <button
                  type="button"
                  className="tab-cat-btn"
                  onClick={() => setClosed(c => ({ ...c, [id]: !c[id] }))}
                >
                  <ChevronRight
                    size={10}
                    style={{
                      color: 'hsl(var(--muted-foreground))',
                      transform: isClosed ? 'none' : 'rotate(90deg)',
                      transition: 'transform .12s',
                    }}
                  />
                  <CatIcon size={11} style={{ color: 'hsl(var(--muted-foreground))' }} />
                  <span>{label}</span>
                </button>

                {!isClosed && blocks.map(({ name, label: blockLabel, Icon }) => {
                  const tier = BLOCK_TIERS[name] ?? 'free';
                  const locked = !isBlockAllowed(name, storeTier);
                  return (
                    <Drawer.Item key={name} name={name}>
                      {() => (
                        <BlockRow
                          name={name}
                          label={blockLabel}
                          Icon={Icon}
                          tier={tier !== 'free' ? tier : null}
                          locked={locked}
                          onAdd={handleAdd}
                        />
                      )}
                    </Drawer.Item>
                  );
                })}
              </div>
            );
          })}
        </Drawer>

        {filtered.length === 0 && (
          <p style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))', textAlign: 'center', marginTop: 24 }}>
            No blocks match “{query}”
          </p>
        )}
      </div>
    </div>
  );
}
