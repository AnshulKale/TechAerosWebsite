'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, color, slider, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv, iconSel } from '../../fields/presets';
import { resolveIcon } from '../../lib/resolveIcon';

const LINE = {
  color:     color('Line color', { def: '#334155' }),
  thickness: slider('Thickness', 1, 8, 1, 'px', { def: 1 }),
  widthPct:  slider('Width', 20, 100, 10, '%', { def: 100 }),
  icon:      { ...iconSel('Icon'), def: 'sparkles', showIf: () => true },
};

function DividerBlock({ variant, line, style }) {
  const l = gv(line, defaultsFor(LINE));
  const thickness = variant === 'icon' ? Math.min(l.thickness, 4) : l.thickness;
  const Icon = resolveIcon(l.icon);

  const rule = (extra = {}) => (
    <div style={{
      height: thickness,
      width: `${l.widthPct}%`,
      margin: '0 auto',
      borderRadius: 99,
      background: l.color,
      ...extra,
    }} />
  );

  return (
    <SectionWrapper style={style}>
      {variant === 'line' && rule()}
      {variant === 'gradient' && rule({
        background: `linear-gradient(to right, transparent, ${l.color}, transparent)`,
      })}
      {variant === 'icon' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: `${l.widthPct}%`, margin: '0 auto' }}>
          <div style={{ flex: 1, height: thickness, borderRadius: 99, background: `linear-gradient(to right, transparent, ${l.color})` }} />
          <Icon size={15} style={{ color: l.color, flexShrink: 0 }} />
          <div style={{ flex: 1, height: thickness, borderRadius: 99, background: `linear-gradient(to left, transparent, ${l.color})` }} />
        </div>
      )}
    </SectionWrapper>
  );
}

export default {
  label: 'Divider',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'line',     label: 'Line' },
        { value: 'gradient', label: 'Gradient fade' },
        { value: 'icon',     label: 'Icon split' },
      ],
    },
    line:  group('Line', LINE),
    style: group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'line',
    line:    defaultsFor(LINE),
    style:   styleDefaults({ padding: padHV(24, 24) }),
  },
  render: (props) => <DividerBlock {...props} />,
};
