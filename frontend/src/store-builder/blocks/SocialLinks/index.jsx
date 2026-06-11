'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, sel, align, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import {
  MessageCircle, Youtube, Twitter, Twitch, Music2, Github, Gamepad2, Globe,
} from 'lucide-react';

const PLATFORMS = {
  discord: { label: 'Discord', Icon: MessageCircle, color: '#5865F2' },
  youtube: { label: 'YouTube', Icon: Youtube,       color: '#FF0000' },
  x:       { label: 'X',       Icon: Twitter,       color: '#e7e9ea' },
  twitch:  { label: 'Twitch',  Icon: Twitch,        color: '#9146FF' },
  tiktok:  { label: 'TikTok',  Icon: Music2,        color: '#69C9D0' },
  github:  { label: 'GitHub',  Icon: Github,        color: '#c9d1d9' },
  roblox:  { label: 'Roblox',  Icon: Gamepad2,      color: '#e2231a' },
  website: { label: 'Website', Icon: Globe,         color: '#94a3b8' },
};

const SIZES = { sm: 16, md: 20, lg: 26 };

const LAYOUT = {
  size: sel('Icon size', [
    { value: 'sm', label: 'Small' },
    { value: 'md', label: 'Medium' },
    { value: 'lg', label: 'Large' },
  ], { def: 'md' }),
  align:     align('Align', { def: 'center', values: ['left', 'center'] }),
  iconColor: color('Icon color', { def: '#cbd5e1' }),
  useBrandColors: { kind: 'toggle', label: 'Brand colors', def: true },
};

const isSafeUrl = (u) => typeof u === 'string' && /^https:\/\//.test(u);

function SocialLinksBlock({ variant, links, layout, style }) {
  const l = gv(layout, defaultsFor(LAYOUT));
  const valid = (links ?? []).filter(item => isSafeUrl(item.url));
  if (valid.length === 0) return null;

  const justify = l.align === 'left' ? 'flex-start' : 'center';
  const iconSize = SIZES[l.size] ?? 20;

  const entries = valid.map((item, i) => {
    const meta = PLATFORMS[item.platform] ?? PLATFORMS.website;
    const tint = l.useBrandColors ? meta.color : l.iconColor;
    return { ...item, meta, tint, key: `${item.platform}-${i}` };
  });

  return (
    <SectionWrapper style={style}>
      <style>{`
        .ta-soc { transition: transform .15s, opacity .15s; opacity: .85; }
        .ta-soc:hover { transform: translateY(-3px); opacity: 1; }
      `}</style>

      {variant === 'row' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: justify }}>
          {entries.map(({ key, url, meta, tint }) => (
            <a key={key} className="ta-soc" href={url} target="_blank" rel="noopener noreferrer" title={meta.label} style={{ color: tint }}>
              <meta.Icon size={iconSize} />
            </a>
          ))}
        </div>
      )}

      {variant === 'buttons' && (
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap" style={{ gap: 10, justifyContent: justify }}>
          {entries.map(({ key, url, label, meta, tint }) => (
            <a
              key={key} className="ta-soc" href={url} target="_blank" rel="noopener noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none',
                fontSize: 12.5, fontWeight: 600, color: 'hsl(var(--foreground))',
                background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
                borderRadius: 999, padding: `${iconSize * 0.4}px ${iconSize * 0.9}px`,
              }}
            >
              <meta.Icon size={iconSize * 0.8} style={{ color: tint }} />
              {label || meta.label}
            </a>
          ))}
        </div>
      )}

      {variant === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" style={{ gap: 12 }}>
          {entries.map(({ key, url, label, meta, tint }) => (
            <a
              key={key} className="ta-soc" href={url} target="_blank" rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none',
                background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
                borderRadius: 12, padding: '14px 16px',
              }}
            >
              <span style={{
                width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: `${tint}1f`, color: tint,
              }}>
                <meta.Icon size={18} />
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'hsl(var(--foreground))' }}>{meta.label}</span>
                <span style={{ display: 'block', fontSize: 11, color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {label || url.replace('https://', '')}
                </span>
              </span>
            </a>
          ))}
        </div>
      )}
    </SectionWrapper>
  );
}

export default {
  label: 'Social Links',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'row',     label: 'Icon row' },
        { value: 'buttons', label: 'Pill buttons' },
        { value: 'cards',   label: 'Platform cards' },
      ],
    },
    links: {
      type: 'array',
      label: 'Links',
      max: 8,
      getItemSummary: (item) => (PLATFORMS[item.platform]?.label ?? 'Link') + (item.label ? ` — ${item.label}` : ''),
      defaultItemProps: { platform: 'discord', url: '', label: '' },
      arrayFields: {
        platform: {
          type: 'select', label: 'Platform',
          options: Object.entries(PLATFORMS).map(([value, { label }]) => ({ value, label })),
        },
        url:   { type: 'text', label: 'URL (https://…)' },
        label: { type: 'text', label: 'Label (optional)' },
      },
    },
    layout: group('Layout', LAYOUT),
    style:  group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'row',
    links: [
      { platform: 'discord', url: 'https://discord.gg/your-server',     label: '' },
      { platform: 'youtube', url: 'https://youtube.com/@your-channel',  label: '' },
      { platform: 'roblox',  url: 'https://www.roblox.com/users/0',     label: '' },
    ],
    layout: defaultsFor(LAYOUT),
    style: styleDefaults({ padding: padHV(24, 32) }),
  },
  render: (props) => <SocialLinksBlock {...props} />,
};
