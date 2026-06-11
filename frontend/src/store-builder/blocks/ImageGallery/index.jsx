'use client';
import { useState, useEffect, useCallback } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, sel, tog, slider, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Images, X, ChevronLeft, ChevronRight } from 'lucide-react';

const LAYOUT = {
  columns: sel('Columns', [
    { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' },
  ], { def: '3' }),
  gap:      slider('Gap', 4, 32, 2, 'px', { def: 12 }),
  rounded:  slider('Corner radius', 0, 24, 2, 'px', { def: 10 }),
  lightbox: tog('Lightbox on click', { def: true }),
};

function Lightbox({ images, index, onClose, onMove }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, onMove]);

  const img = images[index];
  if (!img) return null;

  return (
    <div
      role="dialog" aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(4,8,16,0.92)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
      }}
    >
      <button aria-label="Close" onClick={onClose} style={lbBtn({ top: 16, right: 16 })}><X size={16} /></button>
      {images.length > 1 && (
        <>
          <button aria-label="Previous" onClick={(e) => { e.stopPropagation(); onMove(-1); }} style={lbBtn({ left: 16 })}><ChevronLeft size={18} /></button>
          <button aria-label="Next" onClick={(e) => { e.stopPropagation(); onMove(1); }} style={lbBtn({ right: 16 })}><ChevronRight size={18} /></button>
        </>
      )}
      <figure onClick={e => e.stopPropagation()} style={{ margin: 0, maxWidth: '92vw', maxHeight: '88vh', textAlign: 'center' }}>
        <img src={img.src} alt={img.alt || ''} style={{ maxWidth: '100%', maxHeight: '82vh', borderRadius: 10, objectFit: 'contain' }} />
        {img.caption && <figcaption style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 10 }}>{img.caption}</figcaption>}
      </figure>
    </div>
  );
}

const lbBtn = (pos) => ({
  position: 'absolute', ...pos, top: pos.top ?? '50%',
  transform: pos.top != null ? 'none' : 'translateY(-50%)',
  width: 36, height: 36, borderRadius: 10, border: '1px solid rgba(255,255,255,0.18)',
  background: 'rgba(255,255,255,0.08)', color: '#fff', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2,
});

function ImageGalleryBlock({ variant, images, layout, style, puck }) {
  const l = gv(layout, defaultsFor(LAYOUT));
  const isEditor = puck?.isEditing;
  const [lb, setLb] = useState(null); // open index | null
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const valid = (images ?? []).filter(i => i?.src);
  const onMove = useCallback((d) => setLb(i => (i + d + valid.length) % valid.length), [valid.length]);

  if (valid.length === 0) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '48px 0', border: '2px dashed hsl(var(--border))', borderRadius: 12, color: 'hsl(var(--muted-foreground))' }}>
          <Images size={28} strokeWidth={1.5} />
          <span style={{ fontSize: 12 }}>Add images in the panel →</span>
        </div>
      </SectionWrapper>
    ) : null;
  }

  const cols = parseInt(l.columns, 10) || 3;
  const click = (i) => {
    if (!l.lightbox || isEditor) return;
    setLb(i);
  };

  const imgEl = (img, i, extra = {}) => (
    <img
      key={`${img.src}-${i}`}
      src={img.src}
      alt={img.alt || ''}
      loading="lazy"
      onClick={() => click(i)}
      style={{
        width: '100%', display: 'block', borderRadius: l.rounded,
        cursor: l.lightbox && !isEditor ? 'zoom-in' : undefined,
        ...extra,
      }}
    />
  );

  return (
    <SectionWrapper style={style}>
      {variant === 'masonry' && (
        <div style={{ columnCount: cols, columnGap: l.gap }}>
          {valid.map((img, i) => (
            <div key={i} style={{ breakInside: 'avoid', marginBottom: l.gap }}>{imgEl(img, i)}</div>
          ))}
        </div>
      )}

      {variant === 'filmstrip' && (
        <div style={{ display: 'flex', gap: l.gap, overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: 6 }}>
          {valid.map((img, i) => (
            <div key={i} style={{ flex: '0 0 min(78%, 360px)', scrollSnapAlign: 'start' }}>
              {imgEl(img, i, { aspectRatio: '4/3', objectFit: 'cover' })}
            </div>
          ))}
        </div>
      )}

      {(variant === 'grid' || !variant) && (
        <div
          className={`grid ta-gal-${cols}`}
          style={{ gridTemplateColumns: `repeat(${Math.min(cols, 2)}, 1fr)`, gap: l.gap }}
        >
          <style>{`@media (min-width: 768px) { .ta-gal-${cols} { grid-template-columns: repeat(${cols}, 1fr) !important; } }`}</style>
          {valid.map((img, i) => imgEl(img, i, { aspectRatio: '1/1', objectFit: 'cover' }))}
        </div>
      )}

      {mounted && lb != null && (
        <Lightbox images={valid} index={lb} onClose={() => setLb(null)} onMove={onMove} />
      )}
    </SectionWrapper>
  );
}

export default {
  label: 'Image Gallery',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'grid',      label: 'Grid' },
        { value: 'masonry',   label: 'Masonry' },
        { value: 'filmstrip', label: 'Filmstrip' },
      ],
    },
    images: {
      type: 'array',
      label: 'Images',
      max: 12,
      getItemSummary: (item, i) => item.caption || item.alt || `Image ${i + 1}`,
      defaultItemProps: { src: '', alt: '', caption: '' },
      arrayFields: {
        src:     { type: 'text', label: 'Image URL' },
        alt:     { type: 'text', label: 'Alt text' },
        caption: { type: 'text', label: 'Caption' },
      },
    },
    layout: group('Layout', LAYOUT),
    style:  group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'grid',
    images: [],
    layout: defaultsFor(LAYOUT),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <ImageGalleryBlock {...props} />,
};
