'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, sel, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { resolveIcon, ICON_OPTIONS } from '../../lib/resolveIcon';

const SETTINGS = {
  title: txt('Title', { def: '', maxLength: 60 }),
  columns: sel('Columns', [
    { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' },
  ], { def: '3' }),
  iconColor: color('Icon color', { def: '#2899f9' }),
  iconStyle: sel('Icon style', [
    { value: 'plain',  label: 'Plain' },
    { value: 'circle', label: 'Circle chip' },
    { value: 'square', label: 'Square chip' },
  ], { def: 'circle' }),
};

function IconChip({ name, color, style: chipStyle, size = 20 }) {
  const Icon = resolveIcon(name);
  if (chipStyle === 'plain') return <Icon size={size} style={{ color }} />;
  return (
    <span style={{
      width: size * 2.1, height: size * 2.1, flexShrink: 0,
      borderRadius: chipStyle === 'circle' ? '50%' : 10,
      background: `${color}1c`, color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon size={size} />
    </span>
  );
}

function FeatureListBlock({ variant, items, settings, style }) {
  const s = gv(settings, defaultsFor(SETTINGS));
  const valid = (items ?? []).filter(i => i?.heading);
  if (valid.length === 0) return null;

  const cols = parseInt(s.columns, 10) || 3;
  const title = s.title && (
    <h2 style={{ margin: '0 0 26px', textAlign: 'center', fontSize: 'clamp(1.2rem,2.4vw,1.6rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>
      {s.title}
    </h2>
  );

  if (variant === 'list') {
    return (
      <SectionWrapper style={style}>
        {title}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 680, margin: '0 auto' }}>
          {valid.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <IconChip name={item.icon} color={s.iconColor} style={s.iconStyle} size={18} />
              <div>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>{item.heading}</h3>
                {item.text && <p style={{ margin: '5px 0 0', fontSize: 13, lineHeight: 1.65, color: 'hsl(var(--muted-foreground))' }}>{item.text}</p>}
              </div>
            </div>
          ))}
        </div>
      </SectionWrapper>
    );
  }

  if (variant === 'centered') {
    return (
      <SectionWrapper style={style}>
        {title}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 34, maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
          {valid.map((item, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <IconChip name={item.icon} color={s.iconColor} style={s.iconStyle} size={26} />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{item.heading}</h3>
              {item.text && <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'hsl(var(--muted-foreground))' }}>{item.text}</p>}
            </div>
          ))}
        </div>
      </SectionWrapper>
    );
  }

  // grid (default)
  return (
    <SectionWrapper style={style}>
      {title}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${cols >= 3 ? 'lg:grid-cols-3' : ''} ${cols === 4 ? 'xl:grid-cols-4' : ''}`} style={{ gap: 16 }}>
        {valid.map((item, i) => (
          <div key={i} style={{
            display: 'flex', flexDirection: 'column', gap: 12,
            background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
            borderRadius: 14, padding: '22px 20px',
          }}>
            <IconChip name={item.icon} color={s.iconColor} style={s.iconStyle} />
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>{item.heading}</h3>
            {item.text && <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'hsl(var(--muted-foreground))' }}>{item.text}</p>}
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Feature List',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'grid',     label: 'Card grid' },
        { value: 'list',     label: 'Icon list' },
        { value: 'centered', label: 'Centered stack' },
      ],
    },
    items: {
      type: 'array',
      label: 'Features',
      max: 8,
      getItemSummary: (item, i) => item.heading || `Feature ${i + 1}`,
      defaultItemProps: { icon: 'sparkles', heading: '', text: '' },
      arrayFields: {
        icon:    { type: 'select', label: 'Icon', options: ICON_OPTIONS },
        heading: { type: 'text', label: 'Heading' },
        text:    { type: 'textarea', label: 'Text' },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'grid',
    items: [
      { icon: 'zap',      heading: 'Optimized for performance', text: 'Lightweight assets that keep your game running smoothly.' },
      { icon: 'shield',   heading: 'Commercial license',        text: 'Use everything in your published Roblox experiences.' },
      { icon: 'sparkles', heading: 'Regular updates',           text: 'Assets are maintained and improved over time.' },
    ],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <FeatureListBlock {...props} />,
};
