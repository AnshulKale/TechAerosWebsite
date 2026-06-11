'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, sel, slider, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv, iconSel } from '../../fields/presets';
import { resolveIcon } from '../../lib/resolveIcon';

const CONTENT = {
  title:       txt('Title', { def: 'Ready to level up your game?', maxLength: 80 }),
  subtitle:    txt('Subtitle', { def: '', maxLength: 140 }),
  buttonLabel: txt('Button label', { def: 'Shop Now', maxLength: 24 }),
  buttonHref:  txt('Button link', { def: '#products' }),
  buttonIcon:  { ...iconSel('Button icon'), def: 'arrow-right' },
};

const APPEARANCE = {
  accentColor: color('Accent color', { def: '#2899f9' }),
  titleColor:  color('Title color',  { def: '#f8fafc' }),
  buttonSize: sel('Button size', [
    { value: 'sm', label: 'Small' },
    { value: 'md', label: 'Medium' },
    { value: 'lg', label: 'Large' },
  ], { def: 'md' }),
  buttonRadius: slider('Button radius', 0, 32, 1, 'px', { def: 10 }),
};

const BTN_SIZES = {
  sm: { padding: '8px 16px',  fontSize: 12 },
  md: { padding: '11px 24px', fontSize: 13.5 },
  lg: { padding: '14px 32px', fontSize: 15 },
};

function CTAButton({ c, a }) {
  if (!c.buttonLabel) return null;
  const Icon = resolveIcon(c.buttonIcon);
  const safe = !c.buttonHref || c.buttonHref.startsWith('#') || c.buttonHref.startsWith('/') || c.buttonHref.startsWith('https://') ? c.buttonHref : '#';
  const sz = BTN_SIZES[a.buttonSize] ?? BTN_SIZES.md;
  return (
    <a
      href={safe || '#'}
      className="ta-cta-btn"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0,
        background: a.accentColor, color: '#fff', textDecoration: 'none',
        fontWeight: 700, ...sz, borderRadius: a.buttonRadius ?? 10,
        boxShadow: `0 8px 24px ${String(a.accentColor).startsWith('#') ? a.accentColor + '4d' : 'rgba(0,0,0,0.3)'}`,
        transition: 'transform .15s',
      }}
    >
      {c.buttonLabel} <Icon size={sz.fontSize + 0.5} />
    </a>
  );
}

function CTASectionBlock({ variant, content, appearance, style }) {
  const c = gv(content, defaultsFor(CONTENT));
  const a = gv(appearance, defaultsFor(APPEARANCE));
  const s = style ?? {};

  const title = c.title && (
    <h2 style={{ margin: 0, color: a.titleColor, fontWeight: 800, fontSize: 'clamp(1.3rem,2.6vw,1.8rem)', letterSpacing: '-0.02em' }}>
      {c.title}
    </h2>
  );
  const subtitle = c.subtitle && (
    <p style={{ margin: 0, fontSize: 14, opacity: 0.75, color: a.titleColor, lineHeight: 1.6 }}>{c.subtitle}</p>
  );

  // banner — full-width gradient strip, inline title + button
  if (variant === 'banner') {
    const bg = s.bgColor && s.bgColor !== 'transparent'
      ? s.bgColor
      : `linear-gradient(100deg, ${a.accentColor}26, ${a.accentColor}0d 60%, transparent)`;
    return (
      <SectionWrapper style={{ ...s, bgColor: 'transparent' }}>
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left"
          style={{ background: bg, border: `1px solid ${a.accentColor}33`, borderRadius: 16, padding: '28px 32px' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{title}{subtitle}</div>
          <CTAButton c={c} a={a} />
        </div>
      </SectionWrapper>
    );
  }

  // split — text left, button right
  if (variant === 'split') {
    return (
      <SectionWrapper style={style}>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{title}{subtitle}</div>
          <CTAButton c={c} a={a} />
        </div>
      </SectionWrapper>
    );
  }

  // boxed — rounded card with centered content
  return (
    <SectionWrapper style={{ ...s, bgColor: 'transparent' }}>
      <div style={{
        background: s.bgColor && s.bgColor !== 'transparent' ? s.bgColor : 'hsl(var(--card))',
        border: '1px solid hsl(var(--border))',
        borderRadius: 20, padding: '48px 32px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center',
      }}>
        {title}{subtitle}
        <div style={{ marginTop: 6 }}><CTAButton c={c} a={a} /></div>
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'CTA Section',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'banner', label: 'Banner strip' },
        { value: 'boxed',  label: 'Boxed card' },
        { value: 'split',  label: 'Split row' },
      ],
    },
    content:    group('Content', CONTENT),
    appearance: group('Appearance', APPEARANCE),
    style:      group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant:    'banner',
    content:    defaultsFor(CONTENT),
    appearance: defaultsFor(APPEARANCE),
    style:      styleDefaults({ padding: padHV(24, 56) }),
  },
  render: (props) => <CTASectionBlock {...props} />,
};
