'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { GridCard, CompactCard } from '../../shared/ProductCardItem';
import { ShoppingCart } from 'lucide-react';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';
import { group, sel, tog, slider, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

function EmptyState() {
  return (
    <div style={{
      gridColumn: '1/-1', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '64px 0', opacity: 0.4, gap: 8,
    }}>
      <ShoppingCart style={{ width: 36, height: 36 }} />
      <p style={{ margin: 0, fontSize: 13 }}>No published products yet.</p>
    </div>
  );
}

const gridColsStyle = {
  2: { gridTemplateColumns: 'repeat(2,1fr)' },
  3: { gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' },
  4: { gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))' },
};

const SORTERS = {
  newest:       (a, b) => new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0),
  popular:      (a, b) => (b.stats?.sales ?? b.stats?.reviews ?? 0) - (a.stats?.sales ?? a.stats?.reviews ?? 0),
  'price-asc':  (a, b) => (a.price ?? 0) - (b.price ?? 0),
  'price-desc': (a, b) => (b.price ?? 0) - (a.price ?? 0),
};

const QUERY = {
  columns:  sel('Columns', [
    { value: 2, label: '2' }, { value: 3, label: '3 (responsive)' }, { value: 4, label: '4 (responsive)' },
  ], { def: 3 }),
  maxItems: slider('Max products', 1, 24, 1, '', { def: 8 }),
  sortBy: sel('Sort by', [
    { value: 'newest',     label: 'Newest' },
    { value: 'popular',    label: 'Most popular' },
    { value: 'price-asc',  label: 'Price — low to high' },
    { value: 'price-desc', label: 'Price — high to low' },
  ], { def: 'newest' }),
  showPrice:  tog('Show price',  { def: true }),
  showRating: tog('Show rating', { def: true }),
  gap: slider('Card gap', 8, 48, 2, 'px', { def: 16 }),
};

const CARD = {
  bgColor:      color('Card background', { def: 'transparent' }),
  borderColor:  color('Border color', { def: '#1e293b' }),
  borderWidth:  slider('Border width', 0, 8, 1, 'px', { def: 1 }),
  borderRadius: slider('Corner radius', 0, 48, 1, 'px', { def: 8 }),
  shadow: sel('Shadow', [
    { value: 'none', label: 'None' }, { value: 'sm', label: 'Soft' },
    { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Strong' },
    { value: 'glow', label: 'Glow' },
  ], { def: 'none' }),
  hoverEffect: sel('Hover effect', [
    { value: 'none', label: 'None' }, { value: 'lift', label: 'Lift up' },
    { value: 'brighten', label: 'Brighten' }, { value: 'border', label: 'Border highlight' },
    { value: 'glow', label: 'Glow' },
  ], { def: 'lift' }),
};

function ProductGridBlock({ variant, query, card, style, columns, maxItems, showPrice, showRating, cardStyle }) {
  const { products: allProducts } = useStoreData();
  const q = gv(query, defaultsFor(QUERY));
  const cs = gv(cardStyle ?? card, { ...defaultsFor(CARD), borderStyle: 'solid' });

  // legacy flat-prop support
  const cols = Number(columns ?? q.columns) || 3;
  const limit = maxItems ?? q.maxItems;
  const price = showPrice != null ? showPrice !== 'false' : q.showPrice !== false;
  const rating = showRating != null ? showRating !== 'false' : q.showRating !== false;

  const sorted = [...(allProducts ?? [])].sort(SORTERS[q.sortBy] ?? SORTERS.newest);
  const products = sorted.slice(0, limit);
  const gStyle = gridColsStyle[cols] ?? gridColsStyle[3];

  if (variant === 'compact') {
    return (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: Math.max(6, q.gap / 2) }}>
          {products.length === 0
            ? <EmptyState />
            : products.map(p => <CompactCard key={p._id} product={p} showPrice={price} showRating={rating} cardStyle={cs} />)}
        </div>
      </SectionWrapper>
    );
  }

  return (
    <SectionWrapper style={style}>
      <div style={{ display: 'grid', gap: q.gap, ...gStyle }}>
        {products.length === 0
          ? <EmptyState />
          : products.map(p => <GridCard key={p._id} product={p} showPrice={price} showRating={rating} cardStyle={cs} />)}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Product Grid',
  render: (props) => <ProductGridBlock {...props} />,
  defaultProps: {
    variant: 'grid',
    query:   defaultsFor(QUERY),
    card:    defaultsFor(CARD),
    style:   styleDefaults({ padding: padHV(24, 48) }),
  },
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'grid',    label: 'Grid' },
        { value: 'compact', label: 'Compact list' },
      ],
    },
    query: group('Products', QUERY),
    card:  group('Card style', CARD, { defaultOpen: false }),
    style: group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
};
