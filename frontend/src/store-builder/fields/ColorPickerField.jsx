'use client';
import { useState, useRef, useCallback, useEffect } from 'react';

// ── Color math ─────────────────────────────────────────────────────────────────

function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = v - c;
  let r, g, b;
  if      (h < 60)  { r=c; g=x; b=0; }
  else if (h < 120) { r=x; g=c; b=0; }
  else if (h < 180) { r=0; g=c; b=x; }
  else if (h < 240) { r=0; g=x; b=c; }
  else if (h < 300) { r=x; g=0; b=c; }
  else              { r=c; g=0; b=x; }
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (d > 0) {
    if      (max === r) h = (((g - b) / d) % 6) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else                h = ((r - g) / d + 4) * 60;
    if (h < 0) h += 360;
  }
  return { h: Math.round(h) % 360, s, v };
}

function hexToRgb(hex) {
  if (!hex?.startsWith('#')) return { r: 0, g: 0, b: 0 };
  const h = hex.length === 4
    ? hex[1]+hex[1]+hex[2]+hex[2]+hex[3]+hex[3]
    : hex.slice(1, 7);
  return {
    r: parseInt(h.slice(0, 2), 16) || 0,
    g: parseInt(h.slice(2, 4), 16) || 0,
    b: parseInt(h.slice(4, 6), 16) || 0,
  };
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b]
    .map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
    .join('');
}

// Parse any CSS color string → { hex, alpha (0–100) }
function parseColorValue(val) {
  if (!val || val === 'transparent') return { hex: '#000000', alpha: 0 };
  if (val.startsWith('linear-gradient')) return { hex: '#6366f1', alpha: 100 };
  if (val.startsWith('#')) return { hex: val.slice(0, 7).padEnd(7, '0'), alpha: 100 };
  const m = val.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\s*\)/);
  if (m) {
    return {
      hex:   rgbToHex(parseInt(m[1]), parseInt(m[2]), parseInt(m[3])),
      alpha: m[4] !== undefined ? Math.round(parseFloat(m[4]) * 100) : 100,
    };
  }
  return { hex: '#000000', alpha: 100 };
}

function buildSolid(hex, alpha) {
  if (alpha <= 0) return 'transparent';
  if (alpha >= 100) return hex;
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${(alpha / 100).toFixed(2)})`;
}

// ── Gradient helpers ───────────────────────────────────────────────────────────

const DEFAULT_GRAD = {
  angle: 135,
  stops: [{ color: '#6366f1', pos: 0 }, { color: '#8b5cf6', pos: 100 }],
};

function parseGradient(val) {
  if (!val?.startsWith('linear-gradient')) return DEFAULT_GRAD;
  const m = val.match(/linear-gradient\((\d+)deg,\s*(.+)\)$/);
  if (!m) return DEFAULT_GRAD;
  const stops = m[2].split(',').map(s => {
    const p = s.trim().split(/\s+/);
    return { color: p[0] || '#000000', pos: parseInt(p[1]) || 0 };
  }).filter(s => s.color.startsWith('#') || s.color.startsWith('rgb'));
  return {
    angle: parseInt(m[1]) || 135,
    stops: stops.length >= 2 ? stops : DEFAULT_GRAD.stops,
  };
}

function buildGradient({ angle, stops }) {
  const sorted = [...stops].sort((a, b) => a.pos - b.pos);
  return `linear-gradient(${angle}deg,${sorted.map(s => `${s.color} ${s.pos}%`).join(',')})`;
}

export const GRADIENT_PRESETS = [
  { label: 'Indigo → Purple', css: 'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)' },
  { label: 'Sky → Indigo',    css: 'linear-gradient(135deg,#38bdf8 0%,#6366f1 100%)' },
  { label: 'Emerald → Cyan',  css: 'linear-gradient(135deg,#10b981 0%,#06b6d4 100%)' },
  { label: 'Sunset',          css: 'linear-gradient(135deg,#f97316 0%,#ec4899 100%)' },
  { label: 'Rose → Orange',   css: 'linear-gradient(135deg,#f43f5e 0%,#fb923c 100%)' },
  { label: 'Deep Night',      css: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 100%)' },
  { label: 'Gold',            css: 'linear-gradient(135deg,#fbbf24 0%,#d97706 100%)' },
  { label: 'Neon',            css: 'linear-gradient(135deg,#22c55e 0%,#06b6d4 100%)' },
  { label: 'Aurora',          css: 'linear-gradient(135deg,#818cf8 0%,#34d399 100%)' },
  { label: 'Fire',            css: 'linear-gradient(135deg,#ef4444 0%,#f97316 100%)' },
  { label: 'Twilight',        css: 'linear-gradient(135deg,#7c3aed 0%,#db2777 100%)' },
  { label: 'Ocean',           css: 'linear-gradient(135deg,#0284c7 0%,#0891b2 100%)' },
];

const SOLID_PRESETS = [
  '#ffffff', '#000000', '#1e293b', '#0f172a',
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#fbbf24', '#22c55e', '#10b981',
];

const CHECKER = 'repeating-conic-gradient(#888 0% 25%,transparent 0% 50%) 0 0/8px 8px';

// ── SV Square ─────────────────────────────────────────────────────────────────
//
// Drag to pick saturation (X) and value/brightness (Y).
// onChange is called on every mousemove — the CALLER must RAF-throttle the
// expensive Puck emit if needed (see ColorPickerField.emitColor).

function SvSquare({ hue, s, v, onChange }) {
  const ref      = useRef(null);
  const dragging = useRef(false);
  const cbRef    = useRef(onChange);
  cbRef.current  = onChange;

  const pick = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    cbRef.current({
      s: Math.max(0, Math.min(1, (e.clientX - rect.left)  / rect.width)),
      v: 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    });
  }, []);

  useEffect(() => {
    const mm = (e) => { if (dragging.current) pick(e); };
    const mu = () => { dragging.current = false; };
    document.addEventListener('mousemove', mm);
    document.addEventListener('mouseup',   mu);
    return () => {
      document.removeEventListener('mousemove', mm);
      document.removeEventListener('mouseup',   mu);
    };
  }, [pick]);

  const { r, g, b } = hsvToRgb(hue, s, v);

  return (
    <div
      ref={ref}
      onMouseDown={e => { dragging.current = true; pick(e); e.preventDefault(); }}
      style={{
        position: 'relative',
        width: '100%',
        height: 148,
        flexShrink: 0,
        cursor: 'crosshair',
        userSelect: 'none',
        background: [
          'linear-gradient(to bottom, rgba(0,0,0,0) 0%, #000 100%)',
          `linear-gradient(to right, #fff 0%, hsl(${hue},100%,50%) 100%)`,
        ].join(', '),
      }}
    >
      <div style={{
        position: 'absolute',
        left: `${s * 100}%`,
        top:  `${(1 - v) * 100}%`,
        transform: 'translate(-50%, -50%)',
        width: 12, height: 12, borderRadius: '50%',
        border: '2px solid #fff',
        boxShadow: '0 0 0 1px rgba(0,0,0,0.6)',
        background: `rgb(${r},${g},${b})`,
        pointerEvents: 'none',
      }} />
    </div>
  );
}

// ── Drag Slider ────────────────────────────────────────────────────────────────
//
// onChange fires on every mousemove. The CALLER is responsible for RAF-throttling
// the expensive Puck emit — here we just track dragging + call onChange.

function DragSlider({ value, max, track, dotBg, onChange }) {
  const ref      = useRef(null);
  const dragging = useRef(false);
  const cbRef    = useRef(onChange);
  cbRef.current  = onChange;

  const pick = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    cbRef.current(Math.max(0, Math.min(max, ((e.clientX - rect.left) / rect.width) * max)));
  }, [max]);

  useEffect(() => {
    const mm = (e) => { if (dragging.current) pick(e); };
    const mu = () => { dragging.current = false; };
    document.addEventListener('mousemove', mm);
    document.addEventListener('mouseup',   mu);
    return () => {
      document.removeEventListener('mousemove', mm);
      document.removeEventListener('mouseup',   mu);
    };
  }, [pick]);

  return (
    <div
      ref={ref}
      onMouseDown={e => { dragging.current = true; pick(e); e.preventDefault(); }}
      style={{
        position: 'relative',
        height: 12, borderRadius: 6,
        background: track,
        cursor: 'ew-resize',
        userSelect: 'none',
      }}
    >
      <div style={{
        position: 'absolute',
        top: '50%', left: `${(value / max) * 100}%`,
        transform: 'translate(-50%, -50%)',
        width: 16, height: 16, borderRadius: '50%',
        background: dotBg ?? '#fff',
        border: '2px solid #fff',
        boxShadow: '0 0 0 1px rgba(0,0,0,0.4)',
        pointerEvents: 'none',
      }} />
    </div>
  );
}

// ── Stop Color Picker (mini HSV picker for gradient stops) ─────────────────────
//
// Mounts fresh whenever a stop swatch is clicked.
// Initializes HSV state from `color` prop via lazy useState.
// Calls onCommit(hex) immediately on each interaction for live preview.

function StopColorPicker({ color, onCommit }) {
  const { hex: initHex } = parseColorValue(color.startsWith('#') ? color : '#6366f1');
  const initRgb = hexToRgb(initHex);
  const initHsv = rgbToHsv(initRgb.r, initRgb.g, initRgb.b);

  const [hue,   setHue]   = useState(initHsv.h);
  const [s,     setS]     = useState(initHsv.s);
  const [v,     setV]     = useState(initHsv.v);
  const [hexIn, setHexIn] = useState(initHex);

  // RAF throttle for onCommit during fast drags
  const rafRef    = useRef(null);
  const lastColor = useRef(initHex);

  function emit(hex) {
    lastColor.current = hex;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      onCommit(lastColor.current);
      rafRef.current = null;
    });
  }

  const { r: cr, g: cg, b: cb } = hsvToRgb(hue, s, v);
  const lbl = { fontSize: 10.5, fontWeight: 600, color: 'hsl(var(--muted-foreground))', margin: 0, letterSpacing: '0.02em' };

  return (
    <div style={{
      marginTop: 6,
      border: '1px solid hsl(var(--border))',
      borderRadius: 6,
      overflow: 'hidden',
      background: 'hsl(var(--background))',
    }}>
      <SvSquare
        hue={hue} s={s} v={v}
        onChange={({ s: ns, v: nv }) => {
          setS(ns); setV(nv);
          const { r, g: rg, b } = hsvToRgb(hue, ns, nv);
          const hex = rgbToHex(r, rg, b);
          setHexIn(hex);
          emit(hex);
        }}
      />
      <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {/* Hue */}
        <DragSlider
          value={hue} max={360}
          track="linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"
          dotBg={`hsl(${hue},100%,50%)`}
          onChange={nh => {
            const nh2 = Math.round(Math.min(359, nh));
            setHue(nh2);
            const { r, g: rg, b } = hsvToRgb(nh2, s, v);
            const hex = rgbToHex(r, rg, b);
            setHexIn(hex);
            emit(hex);
          }}
        />
        {/* Hex input */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
          <div style={{
            width: 20, height: 20, borderRadius: 3, flexShrink: 0,
            background: `rgb(${cr},${cg},${cb})`,
            border: '1px solid hsl(var(--border))',
          }} />
          <input
            type="text"
            value={hexIn}
            onChange={e => {
              const v2 = e.target.value;
              setHexIn(v2);
              if (/^#[0-9a-fA-F]{6}$/.test(v2)) {
                const { r, g: rg, b } = hexToRgb(v2);
                const { h, s: ns, v: nv } = rgbToHsv(r, rg, b);
                setHue(h); setS(ns); setV(nv);
                emit(v2);
              }
            }}
            style={{
              flex: 1, fontSize: 11, padding: '3px 6px',
              background: 'transparent', border: '1px solid hsl(var(--border))',
              borderRadius: 4, color: 'inherit', fontFamily: 'monospace', outline: 'none',
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ── Gradient tab ───────────────────────────────────────────────────────────────

function GradientTab({ grad, value, onUpdate, onPreset }) {
  const [editingStop, setEditingStop] = useState(null);
  const lbl = { fontSize: 10.5, fontWeight: 600, color: 'hsl(var(--muted-foreground))', margin: 0, letterSpacing: '0.02em' };
  const row = { display: 'flex', gap: 6, alignItems: 'center' };

  return (
    <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Preview */}
      <div style={{
        height: 32, borderRadius: 6,
        background: buildGradient(grad),
        border: '1px solid hsl(var(--border))',
      }} />

      {/* Angle */}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <p style={lbl}>Angle</p>
        <p style={{ ...lbl, fontFamily: 'monospace' }}>{grad.angle}°</p>
      </div>
      <input
        type="range" min={0} max={360} step={1}
        value={grad.angle}
        onChange={e => onUpdate({ ...grad, angle: parseInt(e.target.value) })}
        style={{ width: '100%', accentColor: 'hsl(var(--primary))' }}
      />

      {/* Stops */}
      <p style={lbl}>Color stops</p>
      {grad.stops.map((stop, i) => (
        <div key={i}>
          <div style={row}>
            {/* Swatch — clicking toggles the mini HSV picker for this stop */}
            <div
              onClick={() => setEditingStop(editingStop === i ? null : i)}
              title={editingStop === i ? 'Close picker' : 'Click to pick color'}
              style={{
                width: 22, height: 22, borderRadius: 4, cursor: 'pointer', flexShrink: 0,
                background: stop.color,
                border: editingStop === i
                  ? '2px solid hsl(var(--primary))'
                  : '1px solid hsl(var(--border))',
                boxSizing: 'border-box',
                transition: 'transform 0.1s',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; }}
            />
            <input
              type="number" min={0} max={100} step={1}
              value={stop.pos}
              onChange={e => {
                const stops = grad.stops.map((s, j) => j === i ? { ...s, pos: parseInt(e.target.value) || 0 } : s);
                onUpdate({ ...grad, stops });
              }}
              style={{
                width: 44, fontSize: 11, padding: '2px 4px', textAlign: 'center',
                background: 'transparent', border: '1px solid hsl(var(--border))',
                borderRadius: 4, color: 'inherit', outline: 'none',
              }}
            />
            <span style={{ ...lbl, flexShrink: 0 }}>%</span>
            {grad.stops.length > 2 && (
              <button
                type="button"
                onClick={() => {
                  if (editingStop === i) setEditingStop(null);
                  onUpdate({ ...grad, stops: grad.stops.filter((_, j) => j !== i) });
                }}
                style={{
                  marginLeft: 'auto', padding: '2px 7px', fontSize: 12, cursor: 'pointer',
                  background: 'transparent', border: '1px solid hsl(var(--border))',
                  borderRadius: 4, color: 'hsl(var(--destructive))',
                }}
              >×</button>
            )}
          </div>

          {/* Inline HSV picker for this stop */}
          {editingStop === i && (
            <StopColorPicker
              key={`stop-${i}-${stop.color}`}
              color={stop.color}
              onCommit={hex => {
                const stops = grad.stops.map((s, j) => j === i ? { ...s, color: hex } : s);
                onUpdate({ ...grad, stops });
              }}
            />
          )}
        </div>
      ))}

      {/* Add stop */}
      <button
        type="button"
        onClick={() => {
          const last   = grad.stops[grad.stops.length - 1];
          const second = grad.stops[grad.stops.length - 2];
          const midPos = Math.round((second.pos + last.pos) / 2) || 50;
          onUpdate({ ...grad, stops: [...grad.stops, { color: '#ffffff', pos: midPos }] });
        }}
        style={{
          width: '100%', padding: '5px', fontSize: 11, cursor: 'pointer',
          background: 'transparent', border: '1px dashed hsl(var(--border))',
          borderRadius: 4, color: 'hsl(var(--muted-foreground))',
        }}
      >+ Add stop</button>

      {/* Presets */}
      <p style={lbl}>Presets</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
        {GRADIENT_PRESETS.map(g => (
          <div
            key={g.label} title={g.label}
            onClick={() => { setEditingStop(null); onPreset(g.css); }}
            style={{
              height: 22, borderRadius: 4, cursor: 'pointer',
              background: g.css,
              border: value === g.css
                ? '2px solid hsl(var(--primary))'
                : '1px solid hsl(var(--border))',
              boxSizing: 'border-box',
              transition: 'transform 0.1s',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main field component ───────────────────────────────────────────────────────
//
// Key design decisions:
//
// 1. NO useEffect for syncing value → picker state.
//    State is initialized from `value` only when the picker is OPENED (toggleOpen).
//    This eliminates the risk of useEffect → setState → Puck onChange → value prop
//    change → useEffect → infinite loop.
//
// 2. RAF throttle for Puck emit (emitColor).
//    Local picker state (hue, s, v, alpha) updates synchronously on every
//    mousemove for perfectly smooth visuals. Puck's onChange is deferred
//    via requestAnimationFrame so Puck re-renders at most 60fps rather than
//    hundreds of times per second during fast dragging.

export default function ColorPickerField({ value, onChange }) {
  const isGrad = typeof value === 'string' && value.startsWith('linear-gradient');

  const [open, setOpen] = useState(false);
  const [tab,  setTab]  = useState('color');

  // Picker internal state (initialized on open, not from useEffect)
  const [hue,   setHue]   = useState(0);
  const [s,     setS]     = useState(0);
  const [v,     setV]     = useState(1);
  const [alpha, setAlpha] = useState(100);
  const [hexIn, setHexIn] = useState('#000000');
  const [grad,  setGrad]  = useState(DEFAULT_GRAD);

  // ── RAF throttle for Puck emit ──────────────────────────────────────────────
  // Local state updates (setHue etc.) remain synchronous for smooth visuals.
  // emitColor() batches the expensive Puck onChange to ≤60fps.
  const rafRef    = useRef(null);
  const lastColor = useRef(null);

  function emitColor(colorStr) {
    lastColor.current = colorStr;
    if (rafRef.current) return; // Already queued — latest value is captured via ref
    rafRef.current = requestAnimationFrame(() => {
      onChange(lastColor.current);
      rafRef.current = null;
    });
  }

  // Load state from current value prop when toggling open
  const toggleOpen = () => {
    if (!open) {
      const isG = typeof value === 'string' && value.startsWith('linear-gradient');
      setTab(isG ? 'gradient' : 'color');
      if (isG) {
        setGrad(parseGradient(value));
      } else if (!value || value === 'transparent') {
        // Start from a fully-opaque white so the first interaction visibly
        // does something — opening on 0% opacity made people think the
        // picker was broken.
        setHue(0); setS(0); setV(1); setAlpha(100); setHexIn('#ffffff');
      } else {
        const { hex, alpha: a } = parseColorValue(value);
        const { r, g: rg, b }   = hexToRgb(hex);
        const { h, s: ns, v: nv } = rgbToHsv(r, rg, b);
        setHue(h); setS(ns); setV(nv); setAlpha(a || 100); setHexIn(hex);
      }
    }
    setOpen(o => !o);
  };

  // Derived current colour from live HSV state
  const { r: cr, g: cg, b: cb } = hsvToRgb(hue, s, v);
  const currentHex = rgbToHex(cr, cg, cb);

  // ── Trigger display (always from value prop — never picker state) ──
  const isTransparent = !value || value === 'transparent';
  const swatchBg = isTransparent ? CHECKER : value;
  const labelText = isTransparent ? 'Transparent' : isGrad ? 'Gradient' : String(value).toUpperCase();

  // ── Style helpers ──
  const lbl    = { fontSize: 10.5, fontWeight: 600, color: 'hsl(var(--muted-foreground))', margin: 0, letterSpacing: '0.02em' };
  const row    = { display: 'flex', gap: 6, alignItems: 'center' };
  const tabBtn = (active) => ({
    flex: 1, padding: '7px 0', fontSize: 11, fontWeight: active ? 700 : 500,
    background: active ? 'hsl(var(--primary))' : 'transparent',
    color: active ? '#fff' : 'hsl(var(--muted-foreground))',
    border: 'none', cursor: 'pointer',
  });

  return (
    <div>
      {/* ── Trigger: input-style button with swatch + value ── */}
      <button
        type="button"
        onClick={toggleOpen}
        style={{
          display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer',
          userSelect: 'none', width: '100%', height: 26, padding: '0 7px',
          background: 'hsl(var(--input))',
          borderWidth: 1, borderStyle: 'solid',
          borderColor: open ? 'hsl(var(--primary))' : 'hsl(var(--border))',
          borderRadius: 6, textAlign: 'left',
          color: 'hsl(var(--foreground))',
          transition: 'border-color .12s',
        }}
      >
        <span style={{
          width: 15, height: 15, borderRadius: 4, flexShrink: 0,
          // visible outline so white/light swatches don't blend into the panel
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.25), 0 0 0 1px rgba(0,0,0,0.35)',
          background: swatchBg, display: 'inline-block',
        }} />
        <span style={{
          fontSize: 10.5, fontWeight: 500,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
        }}>
          {labelText}
        </span>
        <span style={{ fontSize: 9, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>
          {open ? '▲' : '▼'}
        </span>
      </button>

      {/* ── Panel ── */}
      {open && (
        <div style={{
          marginTop: 6, borderRadius: 8,
          border: '1px solid hsl(var(--border))',
          background: 'hsl(var(--card))',
          color: 'hsl(var(--card-foreground))',
          overflow: 'hidden',
        }}>
          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--border))' }}>
            <button type="button" onClick={() => setTab('color')}    style={tabBtn(tab === 'color')}>Color</button>
            <button type="button" onClick={() => setTab('gradient')} style={tabBtn(tab === 'gradient')}>Gradient</button>
          </div>

          {/* ── Color tab ── */}
          {tab === 'color' && (
            <>
              <SvSquare
                hue={hue} s={s} v={v}
                onChange={({ s: ns, v: nv }) => {
                  setS(ns); setV(nv);
                  const { r, g: rg, b } = hsvToRgb(hue, ns, nv);
                  const hex = rgbToHex(r, rg, b);
                  setHexIn(hex);
                  emitColor(buildSolid(hex, alpha));
                }}
              />

              <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={lbl}>Hue</p>
                <DragSlider
                  value={hue} max={360}
                  track="linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"
                  dotBg={`hsl(${hue},100%,50%)`}
                  onChange={nh => {
                    const nh2 = Math.round(Math.min(359, nh));
                    setHue(nh2);
                    const { r, g: rg, b } = hsvToRgb(nh2, s, v);
                    const hex = rgbToHex(r, rg, b);
                    setHexIn(hex);
                    emitColor(buildSolid(hex, alpha));
                  }}
                />

                <div style={{ ...row, justifyContent: 'space-between' }}>
                  <p style={lbl}>Opacity</p>
                  <p style={{ ...lbl }}>{alpha}%</p>
                </div>
                <DragSlider
                  value={alpha} max={100}
                  track={`linear-gradient(to right, rgba(${cr},${cg},${cb},0), rgb(${cr},${cg},${cb}))`}
                  dotBg={`rgb(${cr},${cg},${cb})`}
                  onChange={na => {
                    const na2 = Math.round(na);
                    setAlpha(na2);
                    emitColor(buildSolid(currentHex, na2));
                  }}
                />

                {/* Hex + preview */}
                <div style={row}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 4, flexShrink: 0,
                    background: alpha === 0 ? CHECKER : currentHex,
                    border: '1px solid hsl(var(--border))',
                  }} />
                  <input
                    type="text"
                    value={hexIn}
                    onChange={e => {
                      const v2 = e.target.value;
                      setHexIn(v2);
                      if (/^#[0-9a-fA-F]{6}$/.test(v2)) {
                        const { r, g: rg, b } = hexToRgb(v2);
                        const { h, s: ns, v: nv } = rgbToHsv(r, rg, b);
                        setHue(h); setS(ns); setV(nv);
                        emitColor(buildSolid(v2, alpha));
                      }
                    }}
                    placeholder="#000000"
                    style={{
                      flex: 1, fontSize: 11, padding: '3px 6px',
                      background: 'transparent', border: '1px solid hsl(var(--border))',
                      borderRadius: 4, color: 'inherit', fontFamily: 'monospace', outline: 'none',
                    }}
                  />
                  <span style={lbl}>{alpha}%</span>
                </div>

                {/* Preset swatches */}
                <p style={lbl}>Presets</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  <div
                    title="Transparent"
                    onClick={() => { setAlpha(0); onChange('transparent'); }}
                    style={{
                      width: 22, height: 22, borderRadius: 4, cursor: 'pointer',
                      background: CHECKER,
                      border: isTransparent
                        ? '2px solid hsl(var(--primary))'
                        : '1px solid hsl(var(--border))',
                      boxSizing: 'border-box',
                    }}
                  />
                  {SOLID_PRESETS.map(c => {
                    const active = !isGrad && !isTransparent && value === c;
                    return (
                      <div
                        key={c} title={c}
                        onClick={() => {
                          const { r, g: rg, b } = hexToRgb(c);
                          const { h, s: ns, v: nv } = rgbToHsv(r, rg, b);
                          setHue(h); setS(ns); setV(nv); setAlpha(100); setHexIn(c);
                          onChange(c);
                        }}
                        style={{
                          width: 22, height: 22, borderRadius: 4, cursor: 'pointer',
                          background: c,
                          border: active
                            ? '2px solid hsl(var(--primary))'
                            : '1px solid hsl(var(--border))',
                          boxSizing: 'border-box',
                          transition: 'transform 0.1s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.15)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = ''; }}
                      />
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ── Gradient tab ── */}
          {tab === 'gradient' && (
            <GradientTab
              grad={grad}
              value={value}
              onUpdate={(ng) => { setGrad(ng); onChange(buildGradient(ng)); }}
              onPreset={(css) => { setGrad(parseGradient(css)); onChange(css); }}
            />
          )}
        </div>
      )}
    </div>
  );
}
