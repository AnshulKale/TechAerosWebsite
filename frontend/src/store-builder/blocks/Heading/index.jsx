'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, sel, align, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

const CONTENT = {
  text: txt('Text', { def: 'Section Title', maxLength: 80 }),
  eyebrow: txt('Eyebrow', { def: '', maxLength: 40, help: 'Small label above the heading (Eyebrow variant only)' }),
  level: sel('Level', [
    { value: 'h2', label: 'H2 — Large' },
    { value: 'h3', label: 'H3 — Medium' },
    { value: 'h4', label: 'H4 — Small' },
  ], { def: 'h2' }),
};

const APPEARANCE = {
  align:       align('Align', { def: 'left' }),
  textColor:   color('Text color',   { def: '#f8fafc' }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

const SIZES = { h2: 'clamp(1.5rem,3.2vw,2.1rem)', h3: 'clamp(1.2rem,2.4vw,1.55rem)', h4: 'clamp(1.02rem,1.8vw,1.2rem)' };

function HeadingBlock({ variant, content, appearance, style }) {
  const c = gv(content, defaultsFor(CONTENT));
  const a = gv(appearance, defaultsFor(APPEARANCE));
  if (!c.text) return null;

  const Tag = ['h2', 'h3', 'h4'].includes(c.level) ? c.level : 'h2';
  const base = {
    margin: 0, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15,
    fontSize: SIZES[Tag], color: a.textColor, textAlign: a.align,
  };

  return (
    <SectionWrapper style={style}>
      {variant === 'eyebrow' && (
        <p style={{
          margin: '0 0 6px', fontSize: 11, fontWeight: 700, letterSpacing: '0.14em',
          textTransform: 'uppercase', color: a.accentColor, textAlign: a.align,
        }}>
          {c.eyebrow || 'Featured'}
        </p>
      )}
      <Tag style={base}>{c.text}</Tag>
      {variant === 'accent' && (
        <div style={{
          height: 3, width: 48, borderRadius: 99, background: a.accentColor,
          marginTop: 10,
          marginLeft: a.align === 'center' ? 'auto' : 0,
          marginRight: a.align === 'center' ? 'auto' : a.align === 'right' ? 0 : undefined,
          ...(a.align === 'right' ? { marginLeft: 'auto' } : {}),
        }} />
      )}
    </SectionWrapper>
  );
}

export default {
  label: 'Heading',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'plain',   label: 'Plain' },
        { value: 'accent',  label: 'Accent underline' },
        { value: 'eyebrow', label: 'Eyebrow label' },
      ],
    },
    content:    group('Content', CONTENT),
    appearance: group('Appearance', APPEARANCE),
    style:      group('Style', styleSpecs(), { defaultOpen: false }),
  },
  defaultProps: {
    variant:    'plain',
    content:    defaultsFor(CONTENT),
    appearance: defaultsFor(APPEARANCE),
    style:      styleDefaults({ padding: padHV(24, 16) }),
  },
  render: (props) => <HeadingBlock {...props} />,
};
