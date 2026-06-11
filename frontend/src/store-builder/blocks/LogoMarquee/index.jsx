'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, sel, tog, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

const SETTINGS = {
  title: txt('Title', { def: 'Trusted by creators at', maxLength: 60 }),
  speed: sel('Speed', [
    { value: 'slow', label: 'Slow' }, { value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' },
  ], { def: 'normal' }),
  grayscale: tog('Grayscale until hover', { def: true }),
};

const SPEED_S = { slow: 38, normal: 26, fast: 16 };

function Logo({ logo, grayscale }) {
  const img = (
    <img
      src={logo.src}
      alt={logo.alt || ''}
      loading="lazy"
      className="ta-logo-img"
      style={{
        height: 'clamp(28px, 4vw, 40px)', width: 'auto', objectFit: 'contain',
        filter: grayscale ? 'grayscale(1) opacity(0.65)' : 'none',
        transition: 'filter .2s',
      }}
    />
  );
  return logo.href && /^https:\/\//.test(logo.href)
    ? <a href={logo.href} target="_blank" rel="noopener noreferrer" style={{ flexShrink: 0 }}>{img}</a>
    : <span style={{ flexShrink: 0 }}>{img}</span>;
}

function LogoMarqueeBlock({ variant, logos, settings, style, puck }) {
  const s = gv(settings, defaultsFor(SETTINGS));
  const valid = (logos ?? []).filter(l => l?.src);
  if (valid.length === 0) {
    return puck?.isEditing ? (
      <SectionWrapper style={style}>
        <div style={{ textAlign: 'center', padding: '32px 0', borderWidth: 2, borderStyle: 'dashed', borderColor: 'hsl(var(--border))', borderRadius: 12, color: 'hsl(var(--muted-foreground))', fontSize: 12.5 }}>
          Add logo image URLs in the panel →
        </div>
      </SectionWrapper>
    ) : null;
  }

  // <4 logos forces static; reduced motion handled in CSS
  const isMarquee = variant === 'marquee' && valid.length >= 4;
  const dur = SPEED_S[s.speed] ?? 26;

  return (
    <SectionWrapper style={style}>
      <style>{`
        @keyframes ta-logos { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .ta-logos-track { display: flex; gap: clamp(28px, 5vw, 56px); width: max-content; animation: ta-logos ${dur}s linear infinite; }
        .ta-logos-track:hover .ta-logo-img { filter: none; }
        @media (prefers-reduced-motion: reduce) { .ta-logos-track { animation: none; flex-wrap: wrap; width: auto; justify-content: center; } }
        .ta-logo-img:hover { filter: none !important; }
      `}</style>

      {s.title && (
        <p style={{ margin: '0 0 20px', textAlign: 'center', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'hsl(var(--muted-foreground))' }}>
          {s.title}
        </p>
      )}

      {isMarquee ? (
        <div style={{ overflow: 'hidden', maskImage: 'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)' }}>
          <div className="ta-logos-track">
            {[...valid, ...valid].map((logo, i) => <Logo key={i} logo={logo} grayscale={s.grayscale} />)}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'clamp(24px, 4vw, 48px)', justifyContent: 'center', alignItems: 'center' }}>
          {valid.map((logo, i) => <Logo key={i} logo={logo} grayscale={s.grayscale} />)}
        </div>
      )}
    </SectionWrapper>
  );
}

export default {
  label: 'Logo Marquee',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'marquee', label: 'Auto-scrolling' },
        { value: 'static',  label: 'Static grid' },
      ],
    },
    logos: {
      type: 'array',
      label: 'Logos',
      max: 12,
      getItemSummary: (item, i) => item.alt || `Logo ${i + 1}`,
      defaultItemProps: { src: '', alt: '', href: '' },
      arrayFields: {
        src:  { type: 'text', label: 'Image URL' },
        alt:  { type: 'text', label: 'Alt text' },
        href: { type: 'text', label: 'Link (optional)' },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'marquee',
    logos: [],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 40) }),
  },
  render: (props) => <LogoMarqueeBlock {...props} />,
};
