'use client';
/**
 * PaddingField — Figma-style padding control.
 *
 * Value shape:
 *   { mode: 'all' | 'hv' | 'individual', all, h, v, t, r, b, l }
 *
 * All keys have sensible defaults so partial objects work fine.
 *
 * The sliders keep LOCAL state while dragging and commit to Puck at most once
 * per animation frame — committing every tick rerenders the entire editor and
 * made dragging feel broken.
 */
import { useState, useRef, useEffect, useCallback } from 'react';

const MODES = [
  { key: 'all',        label: 'All',   title: 'Same padding on all four sides' },
  { key: 'hv',         label: 'Axis',  title: 'Separate horizontal / vertical padding' },
  { key: 'individual', label: 'Sides', title: 'Each side individually (top / right / bottom / left)' },
];

function useSmooth(value, commit) {
  const [local, setLocal] = useState(value);
  const dragging = useRef(false);
  const raf = useRef(null);
  const latest = useRef(value);

  useEffect(() => { if (!dragging.current) setLocal(value); }, [value]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const set = useCallback((v) => {
    setLocal(v);
    latest.current = v;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = null;
      commit(latest.current);
    });
  }, [commit]);

  return { local, set, start: () => { dragging.current = true; }, end: () => { dragging.current = false; } };
}

function Row({ icon, title, val, onCommit, max = 240 }) {
  const sv = useSmooth(typeof val === 'number' ? val : 0, onCommit);
  const v = typeof sv.local === 'number' && !isNaN(sv.local) ? sv.local : 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} title={title}>
      <span style={{
        width: 14, textAlign: 'center', fontSize: 12,
        color: 'hsl(var(--muted-foreground))', flexShrink: 0, lineHeight: 1,
      }}>
        {icon}
      </span>
      <input
        type="range" min={0} max={max} step={1} value={v}
        onPointerDown={sv.start}
        onPointerUp={sv.end}
        onChange={e => sv.set(parseInt(e.target.value, 10))}
        style={{ flex: 1, accentColor: 'hsl(var(--primary))', minWidth: 0, cursor: 'pointer', touchAction: 'none' }}
      />
      <input
        type="number" min={0} max={max} step={1} value={v}
        onChange={e => {
          const n = parseInt(e.target.value, 10);
          if (!isNaN(n)) sv.set(Math.min(max, Math.max(0, n)));
        }}
        style={{
          width: 36, padding: '2px 4px', fontSize: 11, textAlign: 'center',
          background: 'transparent',
          borderWidth: 1, borderStyle: 'solid', borderColor: 'hsl(var(--border))',
          borderRadius: 4, color: 'inherit', outline: 'none', flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 10, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>px</span>
    </div>
  );
}

export default function PaddingField({ value, onChange }) {
  const {
    mode = 'hv',
    all  = 48,
    h    = 24,
    v    = 48,
    t    = 48,
    r    = 24,
    b    = 48,
    l    = 24,
  } = value ?? {};

  const update  = (key) => (val) => onChange({ mode, all, h, v, t, r, b, l, [key]: val });
  const setMode = (m) => onChange({ mode: m, all, h, v, t, r, b, l });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {/* Mode toggle — labelled so it's obvious what each does */}
      <div style={{
        display: 'flex', gap: 2,
        background: 'hsl(var(--input))', borderRadius: 6, padding: 2,
        borderWidth: 1, borderStyle: 'solid', borderColor: 'hsl(var(--border))',
      }}>
        {MODES.map(m => (
          <button
            key={m.key}
            type="button"
            title={m.title}
            onClick={() => setMode(m.key)}
            style={{
              flex: 1, padding: '4px 0', fontSize: 10, fontWeight: mode === m.key ? 700 : 500,
              border: 'none', cursor: 'pointer', borderRadius: 4,
              background: mode === m.key ? 'hsl(var(--primary))' : 'transparent',
              color: mode === m.key ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
              transition: 'background 0.15s', lineHeight: 1.2,
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Inputs */}
      {mode === 'all' && (
        <Row icon="□" title="All sides" val={all} onCommit={update('all')} />
      )}
      {mode === 'hv' && (
        <>
          <Row icon="↔" title="Horizontal (left & right)" val={h} onCommit={update('h')} />
          <Row icon="↕" title="Vertical (top & bottom)"   val={v} onCommit={update('v')} />
        </>
      )}
      {mode === 'individual' && (
        <>
          <Row icon="↑" title="Top"    val={t} onCommit={update('t')} />
          <Row icon="→" title="Right"  val={r} onCommit={update('r')} />
          <Row icon="↓" title="Bottom" val={b} onCommit={update('b')} />
          <Row icon="←" title="Left"   val={l} onCommit={update('l')} />
        </>
      )}
    </div>
  );
}

/**
 * resolvePadding(padding, fallbackX?, fallbackY?)
 * Convert a PaddingField value object → CSS padding longhands.
 * Falls back to paddingX/paddingY numbers (legacy flat props).
 */
export function resolvePadding(padding, fallbackX = 24, fallbackY = 48) {
  if (!padding) {
    return {
      paddingTop:    fallbackY,
      paddingRight:  fallbackX,
      paddingBottom: fallbackY,
      paddingLeft:   fallbackX,
    };
  }
  const { mode = 'hv', all = 48, h = 24, v = 48, t = 48, r = 24, b = 48, l = 24 } = padding;
  if (mode === 'all')        return { paddingTop: all, paddingRight: all, paddingBottom: all, paddingLeft: all };
  if (mode === 'hv')         return { paddingTop: v,   paddingRight: h,   paddingBottom: v,   paddingLeft: h   };
  /* individual */           return { paddingTop: t,   paddingRight: r,   paddingBottom: b,   paddingLeft: l   };
}

/** DEFAULT_PADDING — sensible default for block defaultProps. */
export const DEFAULT_PADDING = { mode: 'hv', all: 48, h: 24, v: 48, t: 48, r: 24, b: 48, l: 24 };
