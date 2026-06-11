'use client';
/**
 * Group.jsx — Collapsible property groups for the Puck fields panel.
 *
 * Instead of one flat Puck field per prop (which produced the endless,
 * ungrouped properties panel), each block now declares a handful of GROUP
 * fields — e.g. "Content", "Layout", "Style". A group is a single Puck
 * custom field whose value is an OBJECT holding all the props in that group:
 *
 *   props: {
 *     content: { title: 'Hi', subtitle: '...' },
 *     style:   { bgColor: 'transparent', padding: {...} },
 *   }
 *
 * Each group renders as a Figma-style collapsible section with compact
 * controls (see controls.jsx).
 *
 * ── Schema DSL ────────────────────────────────────────────────────────────────
 * Declare controls with the tiny helpers exported below:
 *
 *   import { group, txt, area, sel, seg, align, tog, slider, num, color, pad } from '../fields/Group';
 *
 *   fields: {
 *     content: group('Content', {
 *       title:    txt('Title', { maxLength: 80 }),
 *       subtitle: area('Subtitle', { maxLength: 160 }),
 *     }),
 *     style: group('Style', {
 *       bgColor: color('Background'),
 *       padding: pad(),
 *     }, { defaultOpen: false }),
 *   }
 *
 * Conditional visibility: any control can declare `showIf: (groupValue) => bool`.
 * For cross-group conditions use Puck's resolveFields at the block level.
 */
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  Row, TextControl, TextAreaControl, SelectControl, SegmentControl,
  AlignControl, ToggleControl, SliderControl, NumberControl,
  ColorControl, PaddingControl,
} from './controls';

// ── Control spec helpers ───────────────────────────────────────────────────────
export const txt    = (label, opts = {})           => ({ kind: 'text',     label, ...opts });
export const area   = (label, opts = {})           => ({ kind: 'textarea', label, ...opts });
export const sel    = (label, options, opts = {})  => ({ kind: 'select',   label, options, ...opts });
export const seg    = (label, options, opts = {})  => ({ kind: 'segment',  label, options, ...opts });
export const align  = (label = 'Align', opts = {}) => ({ kind: 'align',    label, ...opts });
export const tog    = (label, opts = {})           => ({ kind: 'toggle',   label, ...opts });
export const slider = (label, min, max, step = 1, unit = 'px', opts = {}) =>
  ({ kind: 'slider', label, min, max, step, unit, ...opts });
export const num    = (label, opts = {})           => ({ kind: 'number',   label, ...opts });
export const color  = (label, opts = {})           => ({ kind: 'color',    label, ...opts });
export const pad    = (label = 'Padding')          => ({ kind: 'padding',  label, stacked: true });

const CONTROLS = {
  text:     (spec, v, set) => <TextControl     value={v} onChange={set} placeholder={spec.placeholder} maxLength={spec.maxLength} />,
  textarea: (spec, v, set) => <TextAreaControl value={v} onChange={set} placeholder={spec.placeholder} maxLength={spec.maxLength} rows={spec.rows} />,
  select:   (spec, v, set) => <SelectControl   value={v} onChange={set} options={spec.options} />,
  segment:  (spec, v, set) => <SegmentControl  value={v} onChange={set} options={spec.options} />,
  align:    (spec, v, set) => <AlignControl    value={v} onChange={set} withJustify={spec.withJustify} values={spec.values} />,
  toggle:   (spec, v, set) => <ToggleControl   value={v} onChange={set} />,
  slider:   (spec, v, set) => <SliderControl   value={v} onChange={set} min={spec.min} max={spec.max} step={spec.step} unit={spec.unit} />,
  number:   (spec, v, set) => <NumberControl   value={v} onChange={set} min={spec.min} max={spec.max} step={spec.step} placeholder={spec.placeholder} />,
  color:    (spec, v, set) => <ColorControl    value={v} onChange={set} />,
  padding:  (spec, v, set) => <PaddingControl  value={v} onChange={set} />,
};

// Controls whose label should sit ABOVE the control instead of beside it.
const STACKED_KINDS = new Set(['textarea', 'padding']);

// ── Group section UI ───────────────────────────────────────────────────────────
function GroupSection({ label, defaultOpen = true, specs, value, onChange }) {
  const [open, setOpen] = useState(defaultOpen);
  const val = value ?? {};

  return (
    // .ta-group-section margin is set in FieldsWrapper's stylesheet, right
    // next to the field padding it cancels — keeps the two in sync.
    <div className="ta-group-section" style={{ borderBottom: '1px solid hsl(var(--border) / 0.6)' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: 5, width: '100%',
          padding: '8px 12px', background: 'transparent', border: 'none',
          cursor: 'pointer', userSelect: 'none',
        }}
      >
        <ChevronRight
          size={11}
          style={{
            color: 'hsl(var(--muted-foreground))',
            transform: open ? 'rotate(90deg)' : 'none',
            transition: 'transform .12s',
          }}
        />
        <span style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '0.07em',
          textTransform: 'uppercase', color: 'hsl(var(--foreground) / 0.85)',
        }}>
          {label}
        </span>
      </button>

      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '2px 12px 12px' }}>
          {Object.entries(specs).map(([key, spec]) => {
            if (spec.showIf && !spec.showIf(val)) return null;
            const render = CONTROLS[spec.kind];
            if (!render) return null;
            const set = (next) => onChange({ ...val, [key]: next });
            return (
              <Row
                key={key}
                label={spec.label}
                stacked={spec.stacked ?? STACKED_KINDS.has(spec.kind)}
                title={spec.help}
              >
                {render(spec, val[key], set)}
              </Row>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * group(label, specs, opts?) → Puck custom field
 *
 * opts.defaultOpen — section expanded by default (true)
 */
export function group(label, specs, opts = {}) {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange }) => (
      <GroupSection
        label={label}
        defaultOpen={opts.defaultOpen ?? true}
        specs={specs}
        value={value}
        onChange={onChange}
      />
    ),
  };
}

/**
 * defaultsFor(specs) → default value object for a group, pulled from each
 * control spec's `def` property. Use in block defaultProps:
 *
 *   defaultProps: { content: defaultsFor(CONTENT_SPECS) }
 */
export function defaultsFor(specs) {
  return Object.fromEntries(
    Object.entries(specs).map(([k, s]) => [k, s.def]),
  );
}
