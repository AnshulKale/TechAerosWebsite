'use client';
import { group, slider, color, defaultsFor } from '../../fields/Group';
import { gv } from '../../fields/presets';
import { resolveBg } from '../../shared/SectionWrapper';

const LAYOUT = {
  height:       slider('Height', 8, 240, 8, 'px', { def: 48 }),
  mobileHeight: slider('Mobile height', 0, 240, 8, 'px', { def: 0, help: '0 = same as desktop height' }),
  bgColor:      color('Background', { def: 'transparent' }),
};

function SpacerBlock({ layout, puck }) {
  const l = gv(layout, defaultsFor(LAYOUT));
  const isEditor = puck?.isEditing;
  const id = `sp-${l.height}-${l.mobileHeight}`;

  return (
    <div
      aria-hidden="true"
      className={id}
      style={{
        height: l.height,
        ...resolveBg(l.bgColor),
        ...(isEditor ? {
          outline: '1px dashed hsl(var(--border))',
          outlineOffset: -1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        } : {}),
      }}
    >
      {l.mobileHeight > 0 && (
        <style>{`@media (max-width:767px){ .${id}{ height:${l.mobileHeight}px !important; } }`}</style>
      )}
      {isEditor && (
        <span style={{ fontSize: 10, color: 'hsl(var(--muted-foreground))', userSelect: 'none' }}>
          {l.height}px
        </span>
      )}
    </div>
  );
}

export default {
  label: 'Spacer',
  fields: {
    layout: group('Spacing', LAYOUT),
  },
  defaultProps: {
    layout: defaultsFor(LAYOUT),
  },
  render: (props) => <SpacerBlock {...props} />,
};
