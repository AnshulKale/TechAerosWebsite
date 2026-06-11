'use client';
/**
 * ProductCardItem.jsx
 *
 * Separate, self-contained product card renderer used by ProductGrid.
 * Accepts a `cardStyle` prop (object) with full Figma-style controls:
 *   bgColor, borderColor, borderWidth, borderStyle, borderRadius,
 *   shadow, hoverEffect.
 *
 * Intentionally separate from ProductGrid/index.jsx so card styles
 * can evolve independently.
 */
import Link from 'next/link';
import { Star } from 'lucide-react';
import { assetUrl } from '@/lib/assetUrl';

// ── Background helper (handles solid + gradient) ──────────────────────────────
function resolveBg(bgColor) {
  if (!bgColor || bgColor === 'transparent') return {};
  if (bgColor.startsWith('linear-gradient')) return { background: bgColor };
  return { backgroundColor: bgColor };
}

// ── Shadow presets ────────────────────────────────────────────────────────────
const shadowMap = {
  none:  'none',
  sm:    '0 1px 4px rgba(0,0,0,0.35)',
  md:    '0 4px 16px rgba(0,0,0,0.45)',
  lg:    '0 8px 32px rgba(0,0,0,0.55)',
  glow:  '0 0 28px rgba(99,102,241,0.35)',
};

// ── Stars ─────────────────────────────────────────────────────────────────────
function Stars({ rating, reviews }) {
  if (!reviews) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginTop: 4 }}>
      {[1,2,3,4,5].map(i => (
        <Star key={i} style={{
          width: 11, height: 11,
          fill:  i <= Math.round(rating) ? '#fbbf24' : 'transparent',
          color: i <= Math.round(rating) ? '#fbbf24' : '#94a3b8',
        }} />
      ))}
      <span style={{ fontSize: 10, opacity: 0.55, marginLeft: 2 }}>({reviews})</span>
    </div>
  );
}

// ── Grid card (default, 16:9 thumbnail on top) ────────────────────────────────
export function GridCard({ product, showPrice, showRating, cardStyle = {} }) {
  const {
    bgColor      = 'transparent',
    borderColor  = '#1e293b',
    borderWidth  = 1,
    borderStyle  = 'solid',
    borderRadius = 8,
    shadow       = 'none',
    hoverEffect  = 'lift',
  } = cardStyle;

  const thumb = assetUrl(product.thumbnailUrl) || '/placeholder-image.svg';
  const price = product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`;

  const baseStyle = {
    textDecoration: 'none',
    color: 'inherit',
    display: 'block',
    borderRadius,
    overflow: 'hidden',
    borderWidth,
    borderStyle,
    borderColor,
    ...resolveBg(bgColor),
    boxShadow: shadowMap[shadow] ?? 'none',
    transition: 'transform 0.18s, box-shadow 0.18s, filter 0.18s, border-color 0.18s',
  };

  const handleEnter = (e) => {
    if (hoverEffect === 'lift')     { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.5)'; }
    if (hoverEffect === 'brighten') { e.currentTarget.style.filter = 'brightness(1.12)'; }
    if (hoverEffect === 'border')   { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.55)'; }
    if (hoverEffect === 'glow')     { e.currentTarget.style.boxShadow = '0 0 28px rgba(99,102,241,0.4)'; }
  };
  const handleLeave = (e) => {
    e.currentTarget.style.transform = '';
    e.currentTarget.style.filter = '';
    e.currentTarget.style.boxShadow = shadowMap[shadow] ?? 'none';
    e.currentTarget.style.borderColor = borderColor;
  };

  return (
    <Link
      href={`/products/${product.slug}`}
      style={baseStyle}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {/* Thumbnail */}
      <div style={{ aspectRatio: '16/9', overflow: 'hidden', background: '#000' }}>
        <img
          src={thumb}
          alt={product.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.05)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
        />
      </div>
      {/* Info */}
      <div style={{ padding: '10px 12px' }}>
        <p style={{
          margin: 0, fontSize: 13, fontWeight: 600,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {product.name}
        </p>
        {showRating !== 'false' && (
          <Stars rating={product.stats?.rating} reviews={product.stats?.reviews} />
        )}
        {showPrice !== 'false' && (
          <p style={{
            margin: '8px 0 0', fontSize: 13, fontWeight: 700,
            color: product.price === 0 ? '#22c55e' : undefined,
          }}>
            {price}
          </p>
        )}
      </div>
    </Link>
  );
}

// ── Compact row (thumbnail left, text right) ───────────────────────────────────
export function CompactCard({ product, showPrice, showRating, cardStyle = {} }) {
  const {
    bgColor      = 'transparent',
    borderColor  = '#1e293b',
    borderWidth  = 1,
    borderStyle  = 'solid',
    borderRadius = 8,
    shadow       = 'none',
    hoverEffect  = 'lift',
  } = cardStyle;

  const thumb = assetUrl(product.thumbnailUrl) || '/placeholder-image.svg';
  const price = product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`;

  const baseStyle = {
    textDecoration: 'none',
    color: 'inherit',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius,
    borderWidth,
    borderStyle,
    borderColor,
    ...resolveBg(bgColor),
    boxShadow: shadowMap[shadow] ?? 'none',
    transition: 'transform 0.18s, box-shadow 0.18s, filter 0.18s, border-color 0.18s',
  };

  const handleEnter = (e) => {
    if (hoverEffect === 'lift')     { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.4)'; }
    if (hoverEffect === 'brighten') { e.currentTarget.style.filter = 'brightness(1.12)'; }
    if (hoverEffect === 'border')   { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.55)'; }
    if (hoverEffect === 'glow')     { e.currentTarget.style.boxShadow = '0 0 20px rgba(99,102,241,0.35)'; }
  };
  const handleLeave = (e) => {
    e.currentTarget.style.transform = '';
    e.currentTarget.style.filter = '';
    e.currentTarget.style.boxShadow = shadowMap[shadow] ?? 'none';
    e.currentTarget.style.borderColor = borderColor;
  };

  return (
    <Link href={`/products/${product.slug}`} style={baseStyle} onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      <img src={thumb} alt={product.name} style={{ width: 52, height: 52, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {product.name}
        </p>
        {showRating !== 'false' && <Stars rating={product.stats?.rating} reviews={product.stats?.reviews} />}
      </div>
      {showPrice !== 'false' && (
        <span style={{ fontSize: 13, fontWeight: 700, flexShrink: 0, color: product.price === 0 ? '#22c55e' : undefined }}>
          {price}
        </span>
      )}
    </Link>
  );
}
