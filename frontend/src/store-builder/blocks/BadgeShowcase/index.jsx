'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';
import { group, sel, tog, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { resolveIcon, ICON_OPTIONS } from '../../lib/resolveIcon';

const SETTINGS = {
  autoBadges: tog('Auto store badges', { def: true, help: 'Verified / top-seller flags from your store profile' }),
  size: sel('Size', [
    { value: 'sm', label: 'Small' }, { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Large' },
  ], { def: 'md' }),
};

const SIZE = { sm: { icon: 12, font: 10.5, pad: '5px 10px' }, md: { icon: 14, font: 12, pad: '7px 14px' }, lg: { icon: 17, font: 13.5, pad: '9px 18px' } };

function storeAutoBadges(store) {
  const out = [];
  if (store?.verified || store?.isVerified) out.push({ icon: 'badge-check', label: 'Verified Seller', color: '#2899f9' });
  if ((store?.stats?.sales ?? 0) >= 100)    out.push({ icon: 'trophy', label: 'Top Seller', color: '#f5b14b' });
  if ((store?.stats?.rating ?? 0) >= 4.5)   out.push({ icon: 'star', label: 'Highly Rated', color: '#34c98e' });
  return out;
}

function BadgeShowcaseBlock({ variant, manualBadges, settings, style }) {
  const { store } = useStoreData();
  const s = gv(settings, defaultsFor(SETTINGS));
  const sz = SIZE[s.size] ?? SIZE.md;

  const auto = s.autoBadges ? storeAutoBadges(store) : [];
  const manual = (manualBadges ?? []).filter(b => b?.label);
  // auto first, dedupe by label
  const seen = new Set();
  const badges = [...auto, ...manual].filter(b => {
    if (seen.has(b.label)) return false;
    seen.add(b.label);
    return true;
  }).slice(0, 8);

  if (badges.length === 0) return null;

  const chip = (b, i, stackedTile = false) => {
    const Icon = resolveIcon(b.icon);
    const tint = b.color || '#2899f9';
    return stackedTile ? (
      <div key={i} style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9,
        background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
        borderRadius: 14, padding: '20px 12px', textAlign: 'center',
      }}>
        <span style={{ width: 40, height: 40, borderRadius: 12, background: `${tint}1c`, color: tint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={19} />
        </span>
        <span style={{ fontSize: 12, fontWeight: 700 }}>{b.label}</span>
      </div>
    ) : (
      <span key={i} style={{
        display: 'inline-flex', alignItems: 'center', gap: 7,
        background: `${tint}16`, color: tint, border: `1px solid ${tint}40`,
        borderRadius: 999, padding: sz.pad, fontSize: sz.font, fontWeight: 700,
      }}>
        <Icon size={sz.icon} /> {b.label}
      </span>
    );
  };

  return (
    <SectionWrapper style={style}>
      {variant === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: 12 }}>
          {badges.map((b, i) => chip(b, i, true))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {badges.map((b, i) => chip(b, i))}
        </div>
      )}
    </SectionWrapper>
  );
}

export default {
  label: 'Badge Showcase',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'row',  label: 'Chip row' },
        { value: 'grid', label: 'Badge tiles' },
      ],
    },
    manualBadges: {
      type: 'array',
      label: 'Custom badges',
      max: 8,
      getItemSummary: (item, i) => item.label || `Badge ${i + 1}`,
      defaultItemProps: { icon: 'award', label: '', color: '#2899f9' },
      arrayFields: {
        icon:  { type: 'select', label: 'Icon', options: ICON_OPTIONS },
        label: { type: 'text', label: 'Label' },
        color: { type: 'text', label: 'Color (hex)' },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'row',
    manualBadges: [
      { icon: 'shield', label: 'Trusted Creator', color: '#2899f9' },
      { icon: 'zap',    label: 'Fast Support',    color: '#34c98e' },
    ],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 32) }),
  },
  render: (props) => <BadgeShowcaseBlock {...props} />,
};
