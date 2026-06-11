'use client';
import { useState, useEffect } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, tog, slider, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Star, Quote } from 'lucide-react';

const SETTINGS = {
  maxItems:    slider('Max reviews', 1, 9, 1, '', { def: 6 }),
  showAvatars: tog('Show avatars', { def: true }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

function Stars({ rating, accent }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={12}
          style={{
            fill: i <= Math.round(rating ?? 0) ? accent : 'transparent',
            color: i <= Math.round(rating ?? 0) ? accent : 'hsl(var(--border))',
          }}
        />
      ))}
    </div>
  );
}

function AvatarDot({ name }) {
  return (
    <span style={{
      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
      background: 'hsl(var(--muted))', color: 'hsl(var(--foreground))',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 10.5, fontWeight: 700,
    }}>
      {(name ?? '?').slice(0, 2).toUpperCase()}
    </span>
  );
}

function ReviewCard({ review, s }) {
  return (
    <div style={{
      breakInside: 'avoid', marginBottom: 14,
      background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
      borderRadius: 14, padding: '18px 18px 16px',
      display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      <Stars rating={review.rating} accent={s.accentColor} />
      <p style={{
        margin: 0, fontSize: 13, lineHeight: 1.65, color: 'hsl(var(--foreground) / 0.85)',
        display: '-webkit-box', WebkitLineClamp: 6, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>
        {review.text}
      </p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 2 }}>
        {s.showAvatars && <AvatarDot name={review.author} />}
        <span style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>{review.author}</span>
      </div>
    </div>
  );
}

function ReviewsWallBlock({ variant, manualItems, settings, style, puck }) {
  const s = gv(settings, defaultsFor(SETTINGS));
  const isEditor = puck?.isEditing;

  const reviews = (manualItems ?? [])
    .filter(r => r?.text && r?.author)
    .slice(0, s.maxItems);

  // spotlight rotation
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (variant !== 'spotlight' || reviews.length < 2 || isEditor) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setIdx(i => (i + 1) % reviews.length), 6000);
    return () => clearInterval(t);
  }, [variant, reviews.length, isEditor]);

  if (reviews.length === 0) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ textAlign: 'center', padding: '40px 0', opacity: 0.45, fontSize: 12.5 }}>
          Add reviews in the panel → (buyer reviews API hookup comes with the reviews feature)
        </div>
      </SectionWrapper>
    ) : null;
  }

  if (variant === 'spotlight') {
    const r = reviews[Math.min(idx, reviews.length - 1)];
    return (
      <SectionWrapper style={style}>
        <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <Quote size={28} style={{ color: s.accentColor, opacity: 0.7 }} />
          <p style={{
            margin: 0, fontSize: 'clamp(1rem,2vw,1.25rem)', lineHeight: 1.7, fontWeight: 500,
            display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            “{r.text}”
          </p>
          <Stars rating={r.rating} accent={s.accentColor} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>— {r.author}</span>
          {reviews.length > 1 && (
            <div style={{ display: 'flex', gap: 6 }}>
              {reviews.map((_, i) => (
                <button key={i} type="button" aria-label={`Review ${i + 1}`} onClick={() => setIdx(i)} style={{
                  width: 7, height: 7, borderRadius: '50%', border: 'none', padding: 0, cursor: 'pointer',
                  background: i === idx ? s.accentColor : 'hsl(var(--border))',
                }} />
              ))}
            </div>
          )}
        </div>
      </SectionWrapper>
    );
  }

  if (variant === 'carousel') {
    return (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', gap: 14, overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: 6 }}>
          {reviews.map((r, i) => (
            <div key={i} style={{ flex: '0 0 min(85%, 320px)', scrollSnapAlign: 'start' }}>
              <ReviewCard review={r} s={s} />
            </div>
          ))}
        </div>
      </SectionWrapper>
    );
  }

  // wall — masonry via CSS columns
  return (
    <SectionWrapper style={style}>
      <style>{`
        .ta-reviews-wall { column-count: 1; column-gap: 14px; }
        @media (min-width: 640px)  { .ta-reviews-wall { column-count: 2; } }
        @media (min-width: 1024px) { .ta-reviews-wall { column-count: 3; } }
      `}</style>
      <div className="ta-reviews-wall">
        {reviews.map((r, i) => <ReviewCard key={i} review={r} s={s} />)}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Reviews Wall',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'wall',      label: 'Masonry wall' },
        { value: 'carousel',  label: 'Carousel' },
        { value: 'spotlight', label: 'Rotating spotlight' },
      ],
    },
    manualItems: {
      type: 'array',
      label: 'Reviews',
      max: 9,
      getItemSummary: (item, i) => item.author || `Review ${i + 1}`,
      defaultItemProps: { author: '', text: '', rating: 5 },
      arrayFields: {
        author: { type: 'text', label: 'Author' },
        text:   { type: 'textarea', label: 'Review text' },
        rating: { type: 'number', label: 'Rating (1–5)', min: 1, max: 5 },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'wall',
    manualItems: [
      { author: 'BuilderPro99', text: 'The models are super clean and optimized — dropped them straight into my game with zero issues.', rating: 5 },
      { author: 'NovaStudios',  text: 'Great VFX pack, the effects look way more expensive than they cost.', rating: 5 },
      { author: 'KaiDev',       text: 'Fast support and regular updates. Would buy again.', rating: 4 },
    ],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <ReviewsWallBlock {...props} />,
};
