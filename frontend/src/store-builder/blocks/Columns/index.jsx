'use client';
/**
 * Columns — multi-column layout built on Puck SLOTS (0.19+ data model).
 *
 * Each column is a slot field (col0…col3) so nested blocks live on this
 * block's own props. That's what fixes the old data-loss bug: switching
 * from 3 columns to 2 just stops RENDERING col2 — the content stays in the
 * data and reappears the moment you switch back. The editor also shows a
 * notice when hidden columns still hold content.
 */
import { Info } from 'lucide-react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, sel, slider, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

// Ratio presets → CSS fr units. Key format: visible column count is the
// number of entries.
const LAYOUTS = {
  '1-1':     ['1fr', '1fr'],
  '1-2':     ['1fr', '2fr'],
  '2-1':     ['2fr', '1fr'],
  '1-1-1':   ['1fr', '1fr', '1fr'],
  '1-2-1':   ['1fr', '2fr', '1fr'],
  '2-1-1':   ['2fr', '1fr', '1fr'],
  '1-1-2':   ['1fr', '1fr', '2fr'],
  '1-1-1-1': ['1fr', '1fr', '1fr', '1fr'],
};

const LAYOUT = {
  preset: sel('Columns', [
    { value: '1-1',     label: '2 — equal (50/50)' },
    { value: '1-2',     label: '2 — narrow / wide' },
    { value: '2-1',     label: '2 — wide / narrow' },
    { value: '1-1-1',   label: '3 — equal thirds' },
    { value: '1-2-1',   label: '3 — wide center' },
    { value: '2-1-1',   label: '3 — wide left' },
    { value: '1-1-2',   label: '3 — wide right' },
    { value: '1-1-1-1', label: '4 — equal quarters' },
  ], { def: '1-1' }),
  gap: slider('Gap', 0, 96, 4, 'px', { def: 24 }),
  verticalAlign: sel('Vertical align', [
    { value: 'start',   label: 'Top' },
    { value: 'center',  label: 'Center' },
    { value: 'end',     label: 'Bottom' },
    { value: 'stretch', label: 'Stretch' },
  ], { def: 'start' }),
  stackOnMobile: { kind: 'toggle', label: 'Stack on mobile', def: true },
};

function ColumnsBlock(props) {
  const { layout, style, puck } = props;
  const l = gv(layout, defaultsFor(LAYOUT));
  // Legacy flat props support (old saved data used `layout` as a string prop
  // named layout + gap/verticalAlign at the top level).
  const presetKey = typeof props.layout === 'string' ? props.layout : l.preset;
  const cols = LAYOUTS[presetKey] ?? LAYOUTS['1-1'];
  const gap = typeof props.gap === 'number' ? props.gap : l.gap;
  const vAlign = typeof props.verticalAlign === 'string' ? props.verticalAlign : l.verticalAlign;

  const isEditor = puck?.isEditing;
  const slots = [props.col0, props.col1, props.col2, props.col3];

  // _hiddenCols is computed in resolveData (where slot props are still raw
  // arrays) — here they're already transformed into render functions.
  const hiddenWithContent = isEditor
    ? (props._hiddenCols ?? []).filter(i => i >= cols.length)
    : [];

  const uid = `tacols-${cols.length}-${gap}`;

  return (
    <SectionWrapper style={style}>
      {l.stackOnMobile && (
        <style>{`@media (max-width:767px){ .${uid}{ grid-template-columns:1fr !important; } }`}</style>
      )}

      {isEditor && hiddenWithContent.length > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10,
          fontSize: 11.5, padding: '7px 10px', borderRadius: 8,
          background: 'rgba(40,153,249,0.10)', border: '1px solid rgba(40,153,249,0.3)',
          color: '#5db1fa',
        }}>
          <Info size={12} style={{ flexShrink: 0 }} />
          <span>
            {hiddenWithContent.length === 1 ? 'A hidden column still has content' : `${hiddenWithContent.length} hidden columns still have content`}
            {' '}— it's saved and will reappear if you add columns back.
          </span>
        </div>
      )}

      <div
        className={uid}
        style={{
          display: 'grid',
          gridTemplateColumns: cols.join(' '),
          gap,
          alignItems: vAlign,
        }}
      >
        {cols.map((_, i) => {
          const SlotComp = slots[i];
          return (
            <div
              key={i}
              style={isEditor ? {
                minHeight: 90,
                border: '1px dashed hsl(var(--border))',
                borderRadius: 8,
              } : undefined}
            >
              {typeof SlotComp === 'function'
                ? <SlotComp disallow={['Columns', 'Tabs']} minEmptyHeight={88} />
                : null}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Columns',
  /**
   * resolveData runs on insert / field change / move, where slot props are
   * still raw ComponentData arrays — perfect place to flag non-empty columns
   * for the editor's "hidden column has content" notice.
   */
  resolveData: ({ props }) => {
    const hidden = [0, 1, 2, 3].filter(
      i => Array.isArray(props[`col${i}`]) && props[`col${i}`].length > 0,
    );
    return { props: { _hiddenCols: hidden } };
  },
  fields: {
    layout: group('Layout', LAYOUT),
    col0: { type: 'slot' },
    col1: { type: 'slot' },
    col2: { type: 'slot' },
    col3: { type: 'slot' },
    style: group('Style', styleSpecs(), { defaultOpen: false }),
  },
  defaultProps: {
    layout: defaultsFor(LAYOUT),
    col0: [], col1: [], col2: [], col3: [],
    style: styleDefaults({ padding: padHV(24, 32) }),
  },
  render: (props) => <ColumnsBlock {...props} />,
};
