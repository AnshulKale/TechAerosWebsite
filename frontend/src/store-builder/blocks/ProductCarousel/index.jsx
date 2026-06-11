'use client';
import { useRef, useState, useEffect, useCallback } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { GridCard } from '../../shared/ProductCardItem';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';
import { group, txt, sel, tog, slider, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';

const SORTERS = {
  newest:       (a, b) => new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0),
  popular:      (a, b) => (b.stats?.sales ?? b.stats?.reviews ?? 0) - (a.stats?.sales ?? a.stats?.reviews ?? 0),
  'price-asc':  (a, b) => (a.price ?? 0) - (b.price ?? 0),
  'price-desc': (a, b) => (b.price ?? 0) - (a.price ?? 0),
};

const CONTENT = {
  title:    txt('Title', { def: 'Featured Assets', maxLength: 60 }),
  maxItems: slider('Max products', 3, 20, 1, '', { def: 12 }),
  sortBy: sel('Sort by', [
    { value: 'popular',    label: 'Most popular' },
    { value: 'newest',     label: 'Newest' },
    { value: 'price-asc',  label: 'Price — low to high' },
    { value: 'price-desc', label: 'Price — high to low' },
  ], { def: 'popular' }),
};

const BEHAVIOR = {
  autoplay:   tog('Autoplay', { def: false }),
  intervalMs: slider('Interval', 2000, 10000, 500, 'ms', { def: 4000, showIf: v => !!v.autoplay }),
  showArrows: tog('Show arrows', { def: true }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

function ProductCarouselBlock({ variant, content, behavior, style, puck }) {
  const { products: allProducts } = useStoreData();
  const c = gv(content, defaultsFor(CONTENT));
  const b = gv(behavior, defaultsFor(BEHAVIOR));
  const isEditor = puck?.isEditing;

  const trackRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const hoverRef = useRef(false);
  useEffect(() => { setMounted(true); }, []);

  const products = [...(allProducts ?? [])]
    .sort(SORTERS[c.sortBy] ?? SORTERS.popular)
    .slice(0, c.maxItems);

  const scrollBy = useCallback((dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  }, []);

  // Autoplay — starts post-mount only; pauses on hover; respects reduced motion.
  useEffect(() => {
    if (!mounted || !b.autoplay || isEditor) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      if (hoverRef.current) return;
      const el = trackRef.current;
      if (!el) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
      else scrollBy(1);
    }, Math.max(2000, b.intervalMs));
    return () => clearInterval(t);
  }, [mounted, b.autoplay, b.intervalMs, isEditor, scrollBy]);

  if (products.length === 0) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 0', opacity: 0.4, gap: 8 }}>
          <ShoppingCart size={32} />
          <p style={{ margin: 0, fontSize: 13 }}>No products to show yet.</p>
        </div>
      </SectionWrapper>
    ) : null;
  }

  // <3 products → static centered row
  const staticRow = products.length < 3;
  const spotlight = variant === 'spotlight';

  const arrowBtn = (dir) => (
    <button
      type="button"
      aria-label={dir > 0 ? 'Next products' : 'Previous products'}
      onClick={() => scrollBy(dir)}
      style={{
        width: 32, height: 32, borderRadius: 10, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
        color: 'hsl(var(--foreground))', cursor: 'pointer',
      }}
    >
      {dir > 0 ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
    </button>
  );

  return (
    <SectionWrapper style={style}>
      <style>{`
        .ta-carousel { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 8px 2px; }
        .ta-carousel::-webkit-scrollbar { display: none; }
        .ta-carousel > * { scroll-snap-align: start; flex: 0 0 260px; }
        @media (max-width: 1023px) { .ta-carousel > * { flex-basis: 240px; } }
        @media (max-width: 639px)  { .ta-carousel > * { flex-basis: 78%; } }
        .ta-carousel-spot > * { transition: transform .25s, opacity .25s; }
      `}</style>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
        {c.title && (
          <h2 style={{ margin: 0, fontSize: 'clamp(1.15rem,2.2vw,1.45rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {c.title}
            <span style={{ display: 'block', height: 3, width: 40, background: b.accentColor, borderRadius: 99, marginTop: 8 }} />
          </h2>
        )}
        {!staticRow && b.showArrows && (
          <div className="hidden sm:flex" style={{ gap: 6 }}>
            {arrowBtn(-1)}{arrowBtn(1)}
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        className={`ta-carousel${spotlight ? ' ta-carousel-spot' : ''}`}
        style={staticRow ? { justifyContent: 'center', overflowX: 'visible', flexWrap: 'wrap' } : undefined}
        onMouseEnter={() => { hoverRef.current = true; }}
        onMouseLeave={() => { hoverRef.current = false; }}
      >
        {products.map(p => (
          <div key={p._id} style={spotlight ? { opacity: 0.92 } : undefined}>
            <GridCard product={p} showPrice showRating cardStyle={{ borderRadius: 12, borderWidth: 1, borderStyle: 'solid', borderColor: 'hsl(var(--border))', hoverEffect: 'lift' }} />
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Product Carousel',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'cards',     label: 'Cards row' },
        { value: 'spotlight', label: 'Spotlight' },
      ],
    },
    content:  group('Products', CONTENT),
    behavior: group('Behavior', BEHAVIOR),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant:  'cards',
    content:  defaultsFor(CONTENT),
    behavior: defaultsFor(BEHAVIOR),
    style:    styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <ProductCarouselBlock {...props} />,
};
