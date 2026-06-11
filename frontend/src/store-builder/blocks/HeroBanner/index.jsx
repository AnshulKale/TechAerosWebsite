'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, area, sel, align, color, slider, defaultsFor } from '../../fields/Group';
// (sel/slider used by APPEARANCE button controls below)
import { styleDefaults, padHV, gv, styleSpecs } from '../../fields/presets';

const CONTENT = {
  title:    txt('Title',     { def: 'Welcome to my store', maxLength: 80 }),
  subtitle: area('Subtitle', { def: 'High-quality assets for your next Roblox project.', maxLength: 160 }),
  ctaLabel: txt('Button label', { def: 'Browse Assets', maxLength: 24 }),
  ctaHref:  txt('Button link',  { def: '#products', placeholder: '#products or https://…' }),
};

const MEDIA = {
  bgImage:        txt('Image URL', { def: '', placeholder: 'https://…' }),
  overlayOpacity: slider('Overlay', 0, 0.9, 0.05, '', { def: 0.55 }),
  height: sel('Height', [
    { value: 'sm', label: 'Short' },
    { value: 'md', label: 'Medium' },
    { value: 'lg', label: 'Tall' },
  ], { def: 'md' }),
};

const APPEARANCE = {
  align:       align('Align', { def: 'center', values: ['left', 'center'] }),
  titleColor:  color('Title color',  { def: '#ffffff' }),
  textColor:   color('Text color',   { def: 'rgba(255,255,255,0.85)' }),
  accentColor: color('Button color', { def: '#2899f9' }),
  buttonSize: sel('Button size', [
    { value: 'sm', label: 'Small' },
    { value: 'md', label: 'Medium' },
    { value: 'lg', label: 'Large' },
  ], { def: 'md' }),
  buttonRadius: slider('Button radius', 0, 32, 1, 'px', { def: 10 }),
};

const BTN_SIZES = {
  sm: { padding: '9px 18px',  fontSize: 12.5 },
  md: { padding: '12px 26px', fontSize: 14 },
  lg: { padding: '15px 34px', fontSize: 15.5 },
};

const HEIGHTS = { sm: 'min(40vh, 420px)', md: 'min(55vh, 560px)', lg: 'min(75vh, 720px)' };

function CTAButton({ label, href, accent, size = 'md', radius = 10 }) {
  if (!label) return null;
  const safe = !href || href.startsWith('#') || href.startsWith('/') || href.startsWith('https://') ? href : '#';
  const sz = BTN_SIZES[size] ?? BTN_SIZES.md;
  return (
    <a
      href={safe || '#'}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        background: accent, color: '#fff', textDecoration: 'none',
        fontWeight: 700, ...sz, borderRadius: radius,
        boxShadow: `0 8px 28px ${accent}55`, transition: 'transform .15s, box-shadow .15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
    >
      {label}
    </a>
  );
}

function HeroBannerBlock({ variant, content, media, appearance, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const m = gv(media, defaultsFor(MEDIA));
  const a = gv(appearance, defaultsFor(APPEARANCE));
  const s = style ?? {};

  const minHeight = HEIGHTS[m.height] ?? HEIGHTS.md;
  const hasImage = !!m.bgImage;
  const fallbackBg = s.bgColor && s.bgColor !== 'transparent'
    ? s.bgColor
    : 'linear-gradient(135deg, #0b1322 0%, #11294a 55%, #0d3e75 100%)';

  const alignment = a.align === 'left' ? 'flex-start' : 'center';
  const textAlign = a.align === 'left' ? 'left' : 'center';

  const titleStyle = {
    margin: 0, color: a.titleColor, fontWeight: 800, letterSpacing: '-0.02em',
    fontSize: 'clamp(1.75rem, 5vw, 3.5rem)', lineHeight: 1.08,
    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
  };
  const subStyle = {
    margin: 0, color: a.textColor, fontSize: 'clamp(0.95rem, 1.6vw, 1.15rem)',
    lineHeight: 1.55, maxWidth: 560,
  };

  const inner = (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 18,
      alignItems: alignment, textAlign, justifyContent: 'center',
      minHeight: variant === 'split' ? undefined : minHeight,
      padding: '48px 0', position: 'relative', zIndex: 2,
    }}>
      {c.title && <h1 style={titleStyle}>{c.title}</h1>}
      {c.subtitle && <p style={subStyle}>{c.subtitle}</p>}
      <CTAButton label={c.ctaLabel} href={c.ctaHref} accent={a.accentColor} size={a.buttonSize} radius={a.buttonRadius} />
    </div>
  );

  // ── split: text left, image right in rounded frame ──
  if (variant === 'split') {
    return (
      <SectionWrapper style={{ ...s, bgColor: s.bgColor }}>
        <div className="flex flex-col-reverse md:flex-row items-center gap-10" style={{ minHeight }}>
          <div style={{ flex: 1 }}>{inner}</div>
          <div style={{ flex: 1, width: '100%' }}>
            {hasImage ? (
              <img
                src={m.bgImage} alt=""
                style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', borderRadius: 18, boxShadow: '0 24px 64px rgba(0,0,0,0.45)' }}
              />
            ) : (
              <div style={{ width: '100%', aspectRatio: '4/3', borderRadius: 18, background: fallbackBg }} />
            )}
          </div>
        </div>
      </SectionWrapper>
    );
  }

  // ── minimal: gradient bg, oversized typography ──
  if (variant === 'minimal') {
    return (
      <section style={{ background: fallbackBg, width: '100%' }}>
        <div className="mx-auto w-full max-w-[1200px] px-6">{inner}</div>
      </section>
    );
  }

  // ── spotlight: floating glass card over blurred image ──
  if (variant === 'spotlight') {
    return (
      <section style={{ position: 'relative', width: '100%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight }}>
        <div style={{
          position: 'absolute', inset: -24, zIndex: 0,
          background: hasImage ? `url(${m.bgImage}) center/cover` : fallbackBg,
          filter: hasImage ? 'blur(14px) brightness(0.6)' : undefined,
          transform: 'scale(1.06)',
        }} />
        <div style={{
          position: 'relative', zIndex: 2, margin: '64px 24px',
          background: 'rgba(13,20,36,0.55)', backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.12)', borderRadius: 22,
          padding: '12px 48px', maxWidth: 720, width: '100%',
        }}>
          {inner}
        </div>
      </section>
    );
  }

  // ── classic: full-bleed bg image with overlay ──
  return (
    <section style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0, zIndex: 0,
        background: hasImage ? `url(${m.bgImage}) center/cover no-repeat` : fallbackBg,
      }} />
      {hasImage && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 1, background: `rgba(5,10,20,${m.overlayOpacity})` }} />
      )}
      <div className="mx-auto w-full max-w-[1200px] px-6" style={{ position: 'relative', zIndex: 2 }}>
        {inner}
      </div>
    </section>
  );
}

export default {
  label: 'Hero Banner',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'classic',   label: 'Classic — image + overlay' },
        { value: 'split',     label: 'Split — text / image' },
        { value: 'minimal',   label: 'Minimal — gradient' },
        { value: 'spotlight', label: 'Spotlight — glass card' },
      ],
    },
    content:    group('Content', CONTENT),
    media:      group('Media', MEDIA),
    appearance: group('Appearance', APPEARANCE),
    style:      group('Style', styleSpecs({ radius: false, maxWidth: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant:    'classic',
    content:    defaultsFor(CONTENT),
    media:      defaultsFor(MEDIA),
    appearance: defaultsFor(APPEARANCE),
    style:      styleDefaults({ padding: padHV(24, 0) }),
  },
  render: (props) => <HeroBannerBlock {...props} />,
};
