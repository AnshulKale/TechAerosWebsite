'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { resolveIcon, ICON_OPTIONS } from '../../lib/resolveIcon';

const SETTINGS = {
  title:       txt('Title', { def: 'Roadmap', maxLength: 60 }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

const STATUS_COLOR = (accent) => ({
  done:    '#34c98e',
  active:  accent,
  planned: 'hsl(var(--muted-foreground))',
});

function Node({ item, accent }) {
  const Icon = resolveIcon(item.icon);
  const tint = STATUS_COLOR(accent)[item.status] ?? accent;
  return (
    <span
      className={item.status === 'active' ? 'ta-tl-pulse' : ''}
      style={{
        width: 30, height: 30, borderRadius: '50%', flexShrink: 0, zIndex: 1,
        background: `color-mix(in srgb, ${tint} 18%, hsl(var(--background)))`,
        border: `2px solid ${tint}`, color: tint,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Icon size={13} />
    </span>
  );
}

function ItemBody({ item, accent }) {
  return (
    <div>
      {item.date && (
        <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: STATUS_COLOR(accent)[item.status] ?? accent }}>
          {item.date}
        </span>
      )}
      <h3 style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 700 }}>{item.heading}</h3>
      {item.text && <p style={{ margin: '5px 0 0', fontSize: 12.5, lineHeight: 1.6, color: 'hsl(var(--muted-foreground))' }}>{item.text}</p>}
    </div>
  );
}

function TimelineBlock({ variant, items, settings, style }) {
  const s = gv(settings, defaultsFor(SETTINGS));
  const valid = (items ?? []).filter(i => i?.heading);
  if (valid.length === 0) return null;

  const title = s.title && (
    <h2 style={{ margin: '0 0 28px', textAlign: 'center', fontSize: 'clamp(1.2rem,2.4vw,1.6rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>
      {s.title}
    </h2>
  );

  const pulse = (
    <style>{`
      @keyframes ta-tl-pulse { 0%,100% { box-shadow: 0 0 0 0 ${s.accentColor}50; } 50% { box-shadow: 0 0 0 7px ${s.accentColor}00; } }
      .ta-tl-pulse { animation: ta-tl-pulse 2s ease-out infinite; }
      @media (prefers-reduced-motion: reduce) { .ta-tl-pulse { animation: none; } }
    `}</style>
  );

  if (variant === 'horizontal') {
    return (
      <SectionWrapper style={style}>
        {pulse}{title}
        {/* Horizontal on lg+, vertical fallback below */}
        <div className="hidden lg:block">
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${valid.length}, 1fr)`, gap: 16 }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 14, height: 2, background: 'hsl(var(--border))' }} />
            {valid.map((item, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12 }}>
                <Node item={item} accent={s.accentColor} />
                <ItemBody item={item} accent={s.accentColor} />
              </div>
            ))}
          </div>
        </div>
        <div className="lg:hidden">
          <VerticalRail items={valid} accent={s.accentColor} />
        </div>
      </SectionWrapper>
    );
  }

  return (
    <SectionWrapper style={style}>
      {pulse}{title}
      <VerticalRail items={valid} accent={s.accentColor} />
    </SectionWrapper>
  );
}

function VerticalRail({ items, accent }) {
  return (
    <div style={{ position: 'relative', maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div style={{ position: 'absolute', left: 14, top: 8, bottom: 8, width: 2, background: 'hsl(var(--border))' }} />
      {items.map((item, i) => (
        <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <Node item={item} accent={accent} />
          <ItemBody item={item} accent={accent} />
        </div>
      ))}
    </div>
  );
}

export default {
  label: 'Timeline',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'vertical',   label: 'Vertical rail' },
        { value: 'horizontal', label: 'Horizontal track' },
      ],
    },
    items: {
      type: 'array',
      label: 'Milestones',
      max: 10,
      getItemSummary: (item, i) => item.heading || `Milestone ${i + 1}`,
      defaultItemProps: { date: '', heading: '', text: '', icon: 'rocket', status: 'planned' },
      arrayFields: {
        date:    { type: 'text', label: 'Date label' },
        heading: { type: 'text', label: 'Heading' },
        text:    { type: 'textarea', label: 'Text' },
        icon:    { type: 'select', label: 'Icon', options: ICON_OPTIONS },
        status: {
          type: 'select', label: 'Status',
          options: [
            { value: 'done',    label: 'Done' },
            { value: 'active',  label: 'In progress' },
            { value: 'planned', label: 'Planned' },
          ],
        },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'vertical',
    items: [
      { date: 'Q1', heading: 'Store launch', text: 'First asset packs published.', icon: 'rocket', status: 'done' },
      { date: 'Q2', heading: 'New VFX collection', text: 'Particle effects and shaders.', icon: 'sparkles', status: 'active' },
      { date: 'Q3', heading: 'Audio library', text: 'SFX and music loops.', icon: 'music', status: 'planned' },
    ],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <TimelineBlock {...props} />,
};
