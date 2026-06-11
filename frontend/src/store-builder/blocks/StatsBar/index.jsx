'use client';
import { useState, useEffect, useRef } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';
import { group, tog, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { resolveIcon, ICON_OPTIONS } from '../../lib/resolveIcon';

const SETTINGS = {
  autoStats:   tog('Use store stats', { def: true, help: 'Pull product / sales / rating counts automatically' }),
  countUp:     tog('Count-up animation', { def: true }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

/** Animated number — SSR renders the final value; animation starts after the
 *  element scrolls into view (IntersectionObserver), so no hydration issues. */
function CountUpValue({ value, enabled }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(value);
  const started = useRef(false);

  useEffect(() => { setDisplay(value); }, [value]);

  useEffect(() => {
    const numeric = parseFloat(String(value).replace(/[^0-9.]/g, ''));
    if (!enabled || !ref.current || isNaN(numeric)) return;
    const suffix = String(value).replace(/^[\d.,\s]+/, '');
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started.current) return;
      started.current = true;
      const t0 = performance.now();
      const dur = 900;
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = numeric * eased;
        setDisplay((Number.isInteger(numeric) ? Math.round(cur) : cur.toFixed(1)) + suffix);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [enabled, value]);

  return <span ref={ref}>{display}</span>;
}

function StatsBarBlock({ variant, manualStats, settings, style }) {
  const { store } = useStoreData();
  const s = gv(settings, defaultsFor(SETTINGS));

  const auto = [];
  if (s.autoStats && store?.stats) {
    if (store.stats.products != null) auto.push({ value: String(store.stats.products), label: 'Assets',  icon: 'package' });
    if (store.stats.sales    != null) auto.push({ value: String(store.stats.sales),    label: 'Sales',   icon: 'shopping-cart' });
    if (store.stats.rating   != null) auto.push({ value: store.stats.rating.toFixed(1), label: 'Rating', icon: 'star' });
  }
  const manual = (manualStats ?? []).filter(m => m?.value);
  const stats = [...auto, ...manual].slice(0, 6);
  if (stats.length === 0) return null;

  const StatInner = ({ stat, big }) => {
    const Icon = resolveIcon(stat.icon);
    return (
      <>
        {variant === 'cards' && (
          <span style={{
            width: 38, height: 38, borderRadius: 11, marginBottom: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: `${s.accentColor}1c`, color: s.accentColor,
          }}>
            <Icon size={17} />
          </span>
        )}
        <p style={{ margin: 0, fontSize: big ? 'clamp(1.6rem,3.4vw,2.4rem)' : 'clamp(1.25rem,2.6vw,1.7rem)', fontWeight: 800, letterSpacing: '-0.02em', color: variant === 'minimal' ? s.accentColor : undefined }}>
          <CountUpValue value={stat.value} enabled={s.countUp} />
        </p>
        <p style={{ margin: '3px 0 0', fontSize: variant === 'minimal' ? 10.5 : 12, textTransform: variant === 'minimal' ? 'uppercase' : 'none', letterSpacing: variant === 'minimal' ? '0.1em' : 0, color: 'hsl(var(--muted-foreground))' }}>
          {stat.label}
        </p>
      </>
    );
  };

  return (
    <SectionWrapper style={style}>
      <style>{`@media (min-width: 768px) { .ta-stats-row { grid-template-columns: repeat(${stats.length}, 1fr) !important; } }`}</style>
      <div
        className="ta-stats-row"
        style={{
          display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
          gap: variant === 'cards' ? 14 : 0,
        }}
      >
        {stats.map((stat, i) => (
          <div
            key={`${stat.label}-${i}`}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              textAlign: 'center', padding: variant === 'cards' ? '22px 14px' : '14px 10px',
              ...(variant === 'cards' ? {
                background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 14,
              } : {}),
              ...(variant === 'strip' && i > 0 ? { borderLeft: '1px solid hsl(var(--border))' } : {}),
            }}
          >
            <StatInner stat={stat} big={variant === 'minimal'} />
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Stats Bar',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'strip',   label: 'Strip with separators' },
        { value: 'cards',   label: 'Stat cards' },
        { value: 'minimal', label: 'Minimal numbers' },
      ],
    },
    manualStats: {
      type: 'array',
      label: 'Custom stats',
      max: 6,
      getItemSummary: (item, i) => item.label || `Stat ${i + 1}`,
      defaultItemProps: { value: '', label: '', icon: 'sparkles' },
      arrayFields: {
        value: { type: 'text', label: 'Value (e.g. 1.2k+)' },
        label: { type: 'text', label: 'Label' },
        icon:  { type: 'select', label: 'Icon', options: ICON_OPTIONS },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'strip',
    manualStats: [],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 40) }),
  },
  render: (props) => <StatsBarBlock {...props} />,
};
