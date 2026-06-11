'use client';
/**
 * controls.jsx — Compact, Figma-style input primitives for the store builder.
 *
 * These are NOT Puck fields themselves. They are small controlled components
 * used inside group fields (see Group.jsx). Each one is ~24px tall, 11px type,
 * and styled with the site's shadcn CSS variables so the editor matches the
 * TechAeros theme in both light and dark mode.
 *
 * Every control receives { value, onChange } plus its own config props.
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, AlignLeft, AlignCenter, AlignRight, AlignJustify } from 'lucide-react';
import ColorPickerField from './ColorPickerField';
import PaddingField from './PaddingField';

// ── Shared style tokens ────────────────────────────────────────────────────────
export const C = {
  label:   { fontSize: 11, color: 'hsl(var(--muted-foreground))', lineHeight: 1.2, userSelect: 'none' },
  input: {
    width: '100%', height: 24, padding: '0 7px', fontSize: 11,
    background: 'hsl(var(--input))', color: 'hsl(var(--foreground))',
    // Longhands only — mixing the `border` shorthand with a `borderColor`
    // override (focus ring) makes React warn about conflicting styles.
    borderWidth: 1, borderStyle: 'solid', borderColor: 'hsl(var(--border))',
    borderRadius: 6,
    outline: 'none', transition: 'border-color .12s, box-shadow .12s',
  },
};

const focusRing = {
  borderColor: 'hsl(var(--primary))',
  boxShadow: '0 0 0 1px hsl(var(--primary) / 0.35)',
};

function useFocusStyle() {
  const [focused, setFocused] = useState(false);
  return {
    style: focused ? focusRing : {},
    onFocus: () => setFocused(true),
    onBlur:  () => setFocused(false),
  };
}

// ── Row layout: label left, control right ─────────────────────────────────────
export function Row({ label, children, stacked = false, title }) {
  if (stacked || !label) {
    return (
      <div title={title} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {label && <span style={C.label}>{label}</span>}
        {children}
      </div>
    );
  }
  return (
    <div title={title} style={{ display: 'grid', gridTemplateColumns: '76px 1fr', alignItems: 'center', gap: 8, minHeight: 24 }}>
      <span style={{ ...C.label, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}

// ── Text ───────────────────────────────────────────────────────────────────────
export function TextControl({ value, onChange, placeholder, maxLength }) {
  const f = useFocusStyle();
  return (
    <input
      type="text"
      value={value ?? ''}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      onFocus={f.onFocus} onBlur={f.onBlur}
      style={{ ...C.input, ...f.style }}
    />
  );
}

// ── Textarea ───────────────────────────────────────────────────────────────────
export function TextAreaControl({ value, onChange, placeholder, maxLength, rows = 3 }) {
  const f = useFocusStyle();
  return (
    <textarea
      value={value ?? ''}
      maxLength={maxLength}
      placeholder={placeholder}
      rows={rows}
      onChange={e => onChange(e.target.value)}
      onFocus={f.onFocus} onBlur={f.onBlur}
      style={{ ...C.input, ...f.style, height: 'auto', minHeight: 52, padding: '5px 7px', resize: 'vertical', lineHeight: 1.45, fontFamily: 'inherit' }}
    />
  );
}

// ── Select (native, styled) ───────────────────────────────────────────────────
export function SelectControl({ value, onChange, options = [] }) {
  const f = useFocusStyle();
  return (
    <div style={{ position: 'relative' }}>
      <select
        value={value ?? ''}
        onChange={e => onChange(e.target.value)}
        onFocus={f.onFocus} onBlur={f.onBlur}
        style={{ ...C.input, ...f.style, appearance: 'none', WebkitAppearance: 'none', paddingRight: 22, cursor: 'pointer' }}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={11} style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'hsl(var(--muted-foreground))' }} />
    </div>
  );
}

// ── Segmented control (small buttons; supports icons or text) ─────────────────
export function SegmentControl({ value, onChange, options = [] }) {
  return (
    <div style={{
      display: 'flex', gap: 2, padding: 2, borderRadius: 6,
      background: 'hsl(var(--input))',
      borderWidth: 1, borderStyle: 'solid', borderColor: 'hsl(var(--border))',
    }}>
      {options.map(o => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            title={o.title ?? o.label}
            onClick={() => onChange(o.value)}
            style={{
              flex: 1, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: 3, fontSize: 10.5, fontWeight: active ? 600 : 500,
              border: 'none', borderRadius: 4, cursor: 'pointer',
              background: active ? 'hsl(var(--primary))' : 'transparent',
              color: active ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
              transition: 'background .12s, color .12s',
              minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap',
            }}
          >
            {Icon && <Icon size={11} strokeWidth={2} />}
            {o.label && !o.iconOnly && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── Align control (left / center / right [/ justify]) ────────────────────────
export function AlignControl({ value, onChange, withJustify = false, values }) {
  const opts = [
    { value: 'left',   icon: AlignLeft,   title: 'Left'   },
    { value: 'center', icon: AlignCenter, title: 'Center' },
    { value: 'right',  icon: AlignRight,  title: 'Right'  },
    ...(withJustify ? [{ value: 'justify', icon: AlignJustify, title: 'Justify' }] : []),
  ].filter(o => !values || values.includes(o.value));
  return <SegmentControl value={value} onChange={onChange} options={opts.map(o => ({ ...o, iconOnly: true }))} />;
}

// ── Toggle (switch) ────────────────────────────────────────────────────────────
export function ToggleControl({ value, onChange }) {
  const on = !!value;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      style={{
        width: 28, height: 16, borderRadius: 999, border: 'none', cursor: 'pointer',
        background: on ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
        position: 'relative', transition: 'background .15s', padding: 0, flexShrink: 0,
        display: 'block',
      }}
    >
      <span style={{
        position: 'absolute', top: 2, left: on ? 14 : 2,
        width: 12, height: 12, borderRadius: '50%',
        background: '#fff', transition: 'left .15s',
        boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
      }} />
    </button>
  );
}

// ── Smooth slider plumbing ─────────────────────────────────────────────────────
// Committing to Puck on every drag tick rerenders the whole editor, which made
// sliders feel laggy. Instead the thumb tracks LOCAL state instantly and the
// Puck commit is throttled to one update per animation frame.
export function useSmoothValue(value, onChange) {
  const [local, setLocal] = useState(value);
  const dragging = useRef(false);
  const raf = useRef(null);
  const latest = useRef(value);

  // External updates (undo, manual typing elsewhere) win while not dragging.
  useEffect(() => { if (!dragging.current) setLocal(value); }, [value]);

  const commit = useCallback((v) => {
    latest.current = v;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = null;
      onChange(latest.current);
    });
  }, [onChange]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return {
    local,
    set: (v) => { setLocal(v); commit(v); },
    start: () => { dragging.current = true; },
    end: () => { dragging.current = false; },
  };
}

// ── Slider (range + editable number) ──────────────────────────────────────────
export function SliderControl({ value, onChange, min = 0, max = 100, step = 1, unit = '' }) {
  const parse = (raw) => step < 1 ? parseFloat(raw) : parseInt(raw, 10);
  const sv = useSmoothValue(
    typeof value === 'number' ? value : (parseFloat(value) || min),
    onChange,
  );
  const v = typeof sv.local === 'number' && !isNaN(sv.local) ? sv.local : min;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <input
        type="range" min={min} max={max} step={step} value={v}
        onPointerDown={sv.start}
        onPointerUp={sv.end}
        onChange={e => sv.set(parse(e.target.value))}
        style={{ flex: 1, minWidth: 0, accentColor: 'hsl(var(--primary))', height: 12, cursor: 'pointer', touchAction: 'none' }}
      />
      <input
        type="number" min={min} max={max} step={step} value={v}
        onChange={e => {
          const n = parse(e.target.value);
          if (!isNaN(n)) sv.set(Math.min(max, Math.max(min, n)));
        }}
        style={{ ...C.input, width: 42, height: 22, padding: '0 3px', textAlign: 'center', flexShrink: 0, MozAppearance: 'textfield' }}
      />
      {unit && <span style={{ fontSize: 9.5, color: 'hsl(var(--muted-foreground))', flexShrink: 0, width: 14 }}>{unit}</span>}
    </div>
  );
}

// ── Number (plain) ─────────────────────────────────────────────────────────────
export function NumberControl({ value, onChange, min, max, step = 1, placeholder }) {
  const f = useFocusStyle();
  return (
    <input
      type="number" value={value ?? ''} min={min} max={max} step={step} placeholder={placeholder}
      onChange={e => {
        const n = step < 1 ? parseFloat(e.target.value) : parseInt(e.target.value, 10);
        onChange(isNaN(n) ? undefined : n);
      }}
      onFocus={f.onFocus} onBlur={f.onBlur}
      style={{ ...C.input, ...f.style }}
    />
  );
}

// ── Color — ColorPickerField already renders a compact swatch trigger that
//    expands inline, so we use it directly. ────────────────────────────────────
export function ColorControl({ value, onChange }) {
  return <ColorPickerField value={value} onChange={onChange} />;
}

// ── Padding (re-export wrapper for group usage) ───────────────────────────────
export function PaddingControl({ value, onChange }) {
  return <PaddingField value={value} onChange={onChange} />;
}
