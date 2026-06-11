'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { assetUrl } from '@/lib/assetUrl';
import { Star } from 'lucide-react';
import Link from 'next/link';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';

function Stars({ rating, reviews }) {
  if (!reviews) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
      {[1,2,3,4,5].map(i => (
        <Star key={i} style={{ width: 14, height: 14, fill: i <= Math.round(rating) ? '#fbbf24' : 'transparent', color: i <= Math.round(rating) ? '#fbbf24' : '#475569' }} />
      ))}
      <span style={{ fontSize: 11, opacity: 0.6, marginLeft: 4 }}>({reviews})</span>
    </div>
  );
}

function PlaceholderNote({ isEditing }) {
  if (!isEditing) return null;
  return (
    <div style={{ padding: '32px 24px', border: '2px dashed #334155', borderRadius: 12, textAlign: 'center', opacity: 0.5, fontSize: 13 }}>
      Enter a Product ID in the panel → to feature a product here.
    </div>
  );
}

function Showcase({ product, badgeText, ctaLabel, accentColor, padding, bgColor, isEditing }) {
  if (!product) return <SectionWrapper padding={padding} bgColor={bgColor}><PlaceholderNote isEditing={isEditing} /></SectionWrapper>;
  const thumb = assetUrl(product.thumbnailUrl) || '/placeholder-image.svg';
  const price = product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`;
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40, alignItems: 'center' }}>
        <div style={{ flex: '1 1 280px', borderRadius: 16, overflow: 'hidden', aspectRatio: '16/9', background: '#000' }}>
          <img src={thumb} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {badgeText && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700,
                           padding: '4px 12px', borderRadius: 100, width: 'fit-content',
                           background: `${accentColor}22`, color: accentColor }}>
              ★ {badgeText}
            </span>
          )}
          <h2 style={{ margin: 0, fontSize: 'clamp(1.4rem, 3vw, 2rem)', fontWeight: 800, lineHeight: 1.2 }}>{product.name}</h2>
          <Stars rating={product.stats?.rating} reviews={product.stats?.reviews} />
          {product.description && <p style={{ margin: 0, fontSize: 14, opacity: 0.7, lineHeight: 1.7, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{product.description}</p>}
          <p style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: product.price === 0 ? '#22c55e' : undefined }}>{price}</p>
          {product.slug && (
            <Link href={`/products/${product.slug}`} style={{ display: 'inline-flex', alignItems: 'center', padding: '12px 28px', borderRadius: 8, fontSize: 14, fontWeight: 700, backgroundColor: accentColor, color: '#fff', textDecoration: 'none', width: 'fit-content' }}>
              {ctaLabel}
            </Link>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}

function Banner({ product, badgeText, ctaLabel, accentColor, padding, bgColor, isEditing }) {
  if (!product) return <SectionWrapper padding={padding} bgColor={bgColor}><PlaceholderNote isEditing={isEditing} /></SectionWrapper>;
  const thumb = assetUrl(product.thumbnailUrl) || '/placeholder-image.svg';
  const price = product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`;
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, padding: '16px', borderRadius: 16, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }}>
        <img src={thumb} alt={product.name} style={{ width: 112, height: 70, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 180 }}>
          {badgeText && <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, color: accentColor }}>★ {badgeText}</p>}
          <p style={{ margin: 0, fontWeight: 600, fontSize: 15 }}>{product.name}</p>
          <p style={{ margin: '4px 0 0', fontWeight: 700, fontSize: 14 }}>{price}</p>
        </div>
        {product.slug && (
          <Link href={`/products/${product.slug}`} style={{ display: 'inline-flex', alignItems: 'center', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 700, backgroundColor: accentColor, color: '#fff', textDecoration: 'none', flexShrink: 0 }}>
            {ctaLabel}
          </Link>
        )}
      </div>
    </SectionWrapper>
  );
}

function Card({ product, badgeText, ctaLabel, accentColor, padding, bgColor, isEditing }) {
  if (!product) return <SectionWrapper padding={padding} bgColor={bgColor}><PlaceholderNote isEditing={isEditing} /></SectionWrapper>;
  const thumb = assetUrl(product.thumbnailUrl) || '/placeholder-image.svg';
  const price = product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`;
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ maxWidth: 360, margin: '0 auto', borderRadius: 20, overflow: 'hidden', border: `1px solid ${accentColor}44`, boxShadow: `0 0 60px ${accentColor}22` }}>
        <div style={{ aspectRatio: '16/9', background: '#000' }}>
          <img src={thumb} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {badgeText && <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: accentColor }}>★ {badgeText}</p>}
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{product.name}</h3>
          <Stars rating={product.stats?.rating} reviews={product.stats?.reviews} />
          <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>{price}</p>
          {product.slug && (
            <Link href={`/products/${product.slug}`} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '11px 20px', borderRadius: 8, fontSize: 13, fontWeight: 700, backgroundColor: accentColor, color: '#fff', textDecoration: 'none' }}>
              {ctaLabel}
            </Link>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}

// Backwards-compat bridge: if old data has paddingX/paddingY, convert on the fly
function normalisePadding(padding, paddingX, paddingY) {
  if (padding) return padding;
  return { mode: 'hv', h: paddingX ?? 24, v: paddingY ?? 56, all: paddingY ?? 56, t: paddingY ?? 56, r: paddingX ?? 24, b: paddingY ?? 56, l: paddingX ?? 24 };
}

const CONTENT = {
  badgeText: txt('Badge label',  { def: 'Featured', maxLength: 20 }),
  ctaLabel:  txt('Button label', { def: 'View Asset', maxLength: 24 }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

function FeaturedProductBlock({ variant, productId, content, style, badgeText, ctaLabel, accentColor, padding, paddingX, paddingY, bgColor, puck }) {
  const { products } = useStoreData();
  const byId = Object.fromEntries((products ?? []).map(p => [p._id, p]));
  const product   = productId ? (byId[productId] ?? null) : null;
  const isEditing = puck?.isEditing ?? false;

  const c = gv(content, defaultsFor(CONTENT));
  const s = style ?? {};
  const p = {
    badgeText:   badgeText ?? c.badgeText,
    ctaLabel:    ctaLabel ?? c.ctaLabel,
    accentColor: accentColor ?? c.accentColor,
    padding:     s.padding ?? normalisePadding(padding, paddingX, paddingY),
    bgColor:     s.bgColor ?? bgColor ?? 'transparent',
    isEditing,
  };
  switch (variant) {
    case 'banner': return <Banner product={product} {...p} />;
    case 'card':   return <Card   product={product} {...p} />;
    default:       return <Showcase product={product} {...p} />;
  }
}

export default {
  label: 'Featured Product',
  render: (props) => <FeaturedProductBlock {...props} />,
  defaultProps: {
    variant:   'showcase',
    productId: '',
    content:   defaultsFor(CONTENT),
    style:     styleDefaults({ padding: padHV(24, 56) }),
  },
  /**
   * Product picker: the productId select is populated from the store's
   * published products, passed in via Puck's `metadata` prop.
   */
  resolveFields: (data, { fields, metadata }) => {
    const products = metadata?.products ?? [];
    return {
      ...fields,
      productId: {
        type: 'select',
        label: 'Product',
        options: [
          { value: '', label: '— Choose a product —' },
          ...products.map(p => ({ value: p._id, label: p.name })),
        ],
      },
    };
  },
  fields: {
    variant: { type: 'select', label: 'Variant', options: [{ value: 'showcase', label: 'Showcase (large)' }, { value: 'banner', label: 'Banner strip' }, { value: 'card', label: 'Card' }] },
    productId: { type: 'select', label: 'Product', options: [{ value: '', label: '— Choose a product —' }] },
    content: group('Content', CONTENT),
    style:   group('Style', styleSpecs({ radius: false, maxWidth: false }), { defaultOpen: false }),
  },
};
