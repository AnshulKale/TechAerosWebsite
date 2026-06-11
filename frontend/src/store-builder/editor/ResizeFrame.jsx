'use client';
/**
 * ResizeFrame — Figma-style drag handles for blocks on the canvas.
 *
 * Editor-only. Wraps every block (see config.jsx); when the block is SELECTED
 * it shows:
 *   • left/right edge handles → drag to change `style.maxWidth`
 *   • bottom handle           → drag to change vertical padding
 *
 * Prop updates go through Puck's data dispatcher (walkTree + setData) and are
 * RAF-throttled, with history recorded once on pointer-up. Handles register as
 * overlay portals so Puck's selection overlay doesn't swallow the pointer.
 */
import { useRef, useEffect, useCallback } from 'react';
import { createUsePuck, useGetPuck, walkTree, registerOverlayPortal } from '@puckeditor/core';

const usePuck = createUsePuck();

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Immutably set updated style group on the item with the given id. */
function patchItemStyle(data, config, id, patch) {
  return walkTree(data, config, (content) => content.map(item => (
    item.props.id === id
      ? { ...item, props: { ...item.props, style: { ...(item.props.style ?? {}), ...patch } } }
      : item
  )));
}

function Handle({ pos, title, onDrag, onDone }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const cbs = useRef({ onDrag, onDone });
  cbs.current = { onDrag, onDone };

  useEffect(() => registerOverlayPortal(ref.current, { disableDrag: true }), []);

  // All listeners are NATIVE, not React synthetic: registerOverlayPortal
  // stops pointerdown propagation at the element (so Puck's dnd ignores it),
  // which also prevents React's root-attached synthetic handler from ever
  // seeing the event. Listeners directly on the element still fire.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      drag.current = { x: e.clientX, y: e.clientY };
    };
    const move = (e) => {
      if (!drag.current) return;
      e.preventDefault();
      cbs.current.onDrag(e.clientX - drag.current.x, e.clientY - drag.current.y);
    };
    const up = () => {
      if (!drag.current) return;
      drag.current = null;
      cbs.current.onDone();
    };
    el.addEventListener('pointerdown', down, { capture: true });
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down, { capture: true });
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
    };
  }, []);

  const isSide = pos === 'left' || pos === 'right';
  // Figma-style: white pill with brand border, fully INSIDE the block edge
  // (PreviewWrapper clips overflow, and sitting on the selection outline made
  // the old brand-colored handles invisible).
  const base = {
    position: 'absolute',
    zIndex: 40,
    background: '#fff',
    borderWidth: 2, borderStyle: 'solid', borderColor: 'hsl(var(--primary))',
    borderRadius: 99,
    boxShadow: '0 1px 6px rgba(0,0,0,0.45)',
    touchAction: 'none',
    ...(isSide
      ? { top: '50%', transform: 'translateY(-50%)', width: 9, height: 36, cursor: 'ew-resize', [pos]: 3 }
      : { left: '50%', transform: 'translateX(-50%)', width: 36, height: 9, cursor: 'ns-resize', bottom: 3 }),
  };

  return <div ref={ref} title={title} style={base} />;
}

export default function ResizeFrame({ id, hasMaxWidth, hasPadding, children }) {
  const isSelected = usePuck(s => s.selectedItem?.props?.id === id);
  const getPuck = useGetPuck();

  const startStyle = useRef(null);
  const raf = useRef(null);
  const pending = useRef(null);

  /** Read the CURRENT raw style group from data (render props are resolved). */
  const readStyle = useCallback(() => {
    const { appState, config } = getPuck();
    let found = {};
    walkTree(appState.data, config, (content) => {
      for (const item of content) {
        if (item.props.id === id) found = item.props.style ?? {};
      }
      return content;
    });
    return found;
  }, [getPuck, id]);

  const apply = useCallback((patch, recordHistory = false) => {
    pending.current = { patch, recordHistory };
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = null;
      const { patch: p, recordHistory: rec } = pending.current;
      const { dispatch, config } = getPuck();
      dispatch({
        type: 'setData',
        recordHistory: rec,
        data: (prev) => patchItemStyle(prev, config, id, p),
      });
    });
  }, [getPuck, id]);

  const begin = useCallback(() => {
    if (!startStyle.current) startStyle.current = readStyle();
  }, [readStyle]);

  // width: dragging an edge handle by dx changes total width by 2*dx (centered rail)
  const dragWidth = useCallback((dx, dir) => {
    begin();
    const s = startStyle.current;
    const cur = typeof s.maxWidth === 'number' ? s.maxWidth : 1200;
    apply({ maxWidth: clamp(Math.round(cur + dir * dx * 2), 320, 1920) });
  }, [apply, begin]);

  const dragHeight = useCallback((_, dy) => {
    begin();
    const s = startStyle.current;
    const pad = s.padding ?? {};
    const mode = pad.mode ?? 'hv';
    // adjust the value that drives vertical space in the current mode
    const base = mode === 'all' ? (pad.all ?? 48) : mode === 'individual' ? (pad.b ?? 48) : (pad.v ?? 48);
    const next = clamp(Math.round(base + dy), 0, 320);
    const patch = mode === 'all'
      ? { ...pad, all: next }
      : mode === 'individual'
        ? { ...pad, b: next, t: clamp(Math.round((pad.t ?? 48) + dy), 0, 320) }
        : { ...pad, v: next };
    apply({ padding: { mode: 'hv', all: 48, h: 24, v: 48, t: 48, r: 24, b: 48, l: 24, ...patch } });
  }, [apply, begin]);

  const done = useCallback(() => {
    // commit one history entry for the whole gesture
    if (startStyle.current) {
      const finalStyle = readStyle();
      startStyle.current = null;
      apply(finalStyle, true);
    }
  }, [apply, readStyle]);

  if (!isSelected) return <>{children}</>;

  return (
    <div style={{ position: 'relative' }}>
      {children}
      {hasMaxWidth && (
        <>
          {/* dragging the LEFT edge outward (negative dx) widens the rail */}
          <Handle pos="left"  title="Drag to resize width" onDrag={(dx) => dragWidth(dx, -1)} onDone={done} />
          <Handle pos="right" title="Drag to resize width" onDrag={(dx) => dragWidth(dx, 1)}  onDone={done} />
        </>
      )}
      {hasPadding && (
        <Handle pos="bottom" title="Drag to resize vertical padding" onDrag={(dx, dy) => dragHeight(dx, dy)} onDone={done} />
      )}
    </div>
  );
}
