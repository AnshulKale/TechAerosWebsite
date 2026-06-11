'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, sel, align, slider, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Image as ImageIcon } from 'lucide-react';

const CONTENT = {
  src:     txt('Image URL', { def: '', placeholder: 'https://…' }),
  alt:     txt('Alt text',  { def: '', maxLength: 120 }),
  caption: txt('Caption',   { def: '', maxLength: 140 }),
  href:    txt('Link (optional)', { def: '', placeholder: 'https://… or /products/…' }),
};

const LAYOUT = {
  maxWidth: slider('Max width', 320, 1280, 20, 'px', { def: 960 }),
  rounded:  slider('Corner radius', 0, 32, 2, 'px', { def: 12 }),
  align:    align('Align', { def: 'center' }),
};

function Placeholder() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 8, minHeight: 180, borderRadius: 12,
      border: '2px dashed hsl(var(--border))', color: 'hsl(var(--muted-foreground))',
    }}>
      <ImageIcon size={28} strokeWidth={1.5} />
      <span style={{ fontSize: 12 }}>Add an image URL in the panel →</span>
    </div>
  );
}

function ImageBlockBlock({ variant, content, layout, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const l = gv(layout, defaultsFor(LAYOUT));
  const isEditor = puck?.isEditing;

  if (!c.src) {
    return isEditor ? <SectionWrapper style={style}><Placeholder /></SectionWrapper> : null;
  }

  const margin = l.align === 'center' ? '0 auto' : l.align === 'right' ? '0 0 0 auto' : '0';
  const framed = variant === 'framed';

  const img = (
    <img
      src={c.src}
      alt={c.alt || ''}
      loading="lazy"
      style={{
        width: '100%', display: 'block',
        borderRadius: framed ? Math.max(0, l.rounded - 4) : l.rounded,
      }}
      onError={(e) => { e.currentTarget.src = '/placeholder-image.svg'; }}
    />
  );

  const figure = (
    <figure style={{
      margin, maxWidth: l.maxWidth,
      ...(framed ? {
        border: '1px solid hsl(var(--border))',
        background: 'hsl(var(--card))',
        borderRadius: l.rounded,
        padding: 8,
        boxShadow: '0 14px 44px rgba(0,0,0,0.35)',
      } : {}),
    }}>
      {img}
      {c.caption && (
        <figcaption style={{
          fontSize: 12, color: 'hsl(var(--muted-foreground))',
          padding: framed ? '8px 4px 2px' : '8px 0 0',
          textAlign: 'center',
        }}>
          {c.caption}
        </figcaption>
      )}
    </figure>
  );

  const safeHref = c.href && (c.href.startsWith('/') || c.href.startsWith('#') || c.href.startsWith('https://')) ? c.href : null;

  return (
    <SectionWrapper style={style}>
      {safeHref && !isEditor
        ? <a href={safeHref} style={{ display: 'block', textDecoration: 'none' }}>{figure}</a>
        : figure}
    </SectionWrapper>
  );
}

export default {
  label: 'Image',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'plain',  label: 'Plain' },
        { value: 'framed', label: 'Framed card' },
      ],
    },
    content: group('Content', CONTENT),
    layout:  group('Layout', LAYOUT),
    style:   group('Style', styleSpecs({ radius: false, maxWidth: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'plain',
    content: defaultsFor(CONTENT),
    layout:  defaultsFor(LAYOUT),
    style:   styleDefaults({ padding: padHV(24, 32) }),
  },
  render: (props) => <ImageBlockBlock {...props} />,
};
