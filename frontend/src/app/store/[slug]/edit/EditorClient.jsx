'use client';

import { useState, useCallback, useRef, useEffect, createContext, useContext, useMemo } from 'react';
import { Puck, createUsePuck, outlinePlugin } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import '@/store-builder/editor/theme.css';
import { Blocks } from 'lucide-react';
import { buildConfig } from '@/store-builder/config';
import { saveDraft, publishPage, resetPage } from '@/store-builder/lib/api';
import { migratePageData } from '@/store-builder/lib/migrations';
import { findLockedBlocks, blockRequiredTier } from '@/store-builder/lib/tierGates';
import { toast } from 'sonner';
import {
  Save, Globe, Eye, Lock, X, Trash2, RotateCcw, AlertTriangle,
  Smartphone, Tablet, Monitor, Undo2, Redo2, Crown,
} from 'lucide-react';
import { StoreDataProvider } from '@/store-builder/lib/StoreDataContext';
import BlocksPanel, { StoreTierCtx } from '@/store-builder/editor/BlocksPanel';

const usePuck = createUsePuck();

// ── Viewport context (drives canvas width without prop-drilling) ───────────────
const ViewportCtx = createContext('desktop');
const vpWidths = { mobile: '375px', tablet: '768px', desktop: '100%' };

/**
 * PreviewWrapper is a Puck `preview` override.
 * It reads ViewportCtx so the canvas constrains to mobile/tablet width.
 * Must be defined outside EditorClient so it's a stable reference.
 */
function PreviewWrapper({ children }) {
  const vp = useContext(ViewportCtx);
  const narrow = vp !== 'desktop';
  return (
    <div style={{
      height: '100%',
      overflowY: 'auto',
      display: 'flex',
      justifyContent: 'center',
      padding: narrow ? '20px 16px' : 0,
    }}>
      <div style={{
        width: vpWidths[vp] ?? '100%',
        maxWidth: '100%',
        background: 'hsl(var(--background))',
        flex: vp === 'desktop' ? 1 : undefined,
        boxShadow: narrow
          ? '0 0 0 1px hsl(var(--border)), 0 24px 64px rgba(0,0,0,0.45)'
          : undefined,
        borderRadius: narrow ? 12 : 0,
        overflow: narrow ? 'hidden' : undefined,
        transition: 'width 0.25s ease',
        minHeight: narrow ? undefined : '100%',
        height: narrow ? 'fit-content' : undefined,
      }}>
        {children}
      </div>
    </div>
  );
}

/**
 * FieldsWrapper is a Puck `fields` override.
 * Removes Puck's default padding so our group sections run edge-to-edge,
 * and adds bottom padding so the last group clears the viewport.
 */
function FieldsWrapper({ children }) {
  return (
    <div className="ta-fields" style={{ overflowY: 'auto', overflowX: 'hidden', height: '100%', paddingBottom: 80 }}>
      <style>{`
        /* Native Puck fields (variant select, arrays, richtext) get breathing
           room from the panel edge; our group sections pull themselves back
           to full width with a negative margin (see Group.jsx).
           Depth-independent selector — Puck nests fields at different depths
           depending on the panel (fields plugin vs sidebar). */
        .ta-fields [class*="_PuckFields-field_"] { padding: 6px 12px !important; }
        /* Group sections cancel that padding so they span edge-to-edge —
           defined HERE so the two values can never drift apart. */
        .ta-fields [class*="_PuckFields-field_"] .ta-group-section { margin: -6px -12px; }
        /* …but NOT sub-fields inside array item editors (they have their own chrome) */
        .ta-fields [class*="_ArrayFieldItem-fieldset_"] [class*="_PuckFields-field_"] { padding: 4px 0 !important; }
        .ta-fields [class*="_ArrayFieldItem-fieldset_"] .ta-group-section { margin: 0; }
        .ta-fields [class*="_PuckFields_"] { gap: 0 !important; }
      `}</style>
      {children}
    </div>
  );
}

// ── Locked-blocks modal ────────────────────────────────────────────────────────
function LockedBlocksModal({ lockedBlocks, onRemove, onUpgrade, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', padding: 16 }}>
      <div className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold">Can't publish yet</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {lockedBlocks.length} block{lockedBlocks.length > 1 ? 's' : ''} require{lockedBlocks.length === 1 ? 's' : ''} a higher plan.
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0 mt-0.5">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="space-y-1.5">
          {lockedBlocks.map(type => {
            const req = blockRequiredTier(type);
            return (
              <li key={type} className="flex items-center gap-2 text-xs rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2">
                <Lock className="h-3 w-3 text-amber-400 shrink-0" />
                <span className="flex-1 font-medium">{type}</span>
                <span className="text-muted-foreground capitalize">{req} plan</span>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2 pt-1">
          <button onClick={onRemove} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted transition-colors">
            <Trash2 className="h-3 w-3" /> Remove &amp; publish
          </button>
          <button onClick={onUpgrade} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-xs font-semibold hover:opacity-90 transition-opacity">
            Upgrade plan
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Reset confirmation modal ───────────────────────────────────────────────────
function ResetModal({ onConfirm, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', padding: 16 }}>
      <div className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold">Reset to default layout?</h2>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              This will permanently delete your custom page — both the draft and the published version. Your store will go back to the original default layout. This can't be undone.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 inline-flex items-center justify-center rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive text-destructive-foreground px-3 py-2 text-xs font-semibold hover:opacity-90 transition-opacity">
            <RotateCcw className="h-3 w-3" /> Yes, reset
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Undo / Redo (uses Puck history API — must render inside <Puck>) ───────────
function HistoryButtons() {
  const hasPast   = usePuck(s => s.history.hasPast);
  const hasFuture = usePuck(s => s.history.hasFuture);
  const back      = usePuck(s => s.history.back);
  const forward   = usePuck(s => s.history.forward);

  const btn = (enabled) => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 26, height: 26, borderRadius: 6, border: 'none',
    background: 'transparent', cursor: enabled ? 'pointer' : 'default',
    color: enabled ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground) / 0.4)',
  });

  return (
    <div style={{ display: 'flex', gap: 1 }}>
      <button type="button" title="Undo (Ctrl+Z)" style={btn(hasPast)} disabled={!hasPast} onClick={back}>
        <Undo2 size={13} />
      </button>
      <button type="button" title="Redo (Ctrl+Shift+Z)" style={btn(hasFuture)} disabled={!hasFuture} onClick={forward}>
        <Redo2 size={13} />
      </button>
    </div>
  );
}

// ── Puck overrides object (stable reference — defined outside component) ───────
const puckOverrides = {
  header:  () => null,            // we render our own toolbar above Puck
  preview: PreviewWrapper,
  fields:  FieldsWrapper,
};

// ── Viewport buttons config ───────────────────────────────────────────────────
const VIEWPORTS = [
  { key: 'mobile',  Icon: Smartphone, label: 'Mobile (375px)' },
  { key: 'tablet',  Icon: Tablet,     label: 'Tablet (768px)' },
  { key: 'desktop', Icon: Monitor,    label: 'Desktop'        },
];

// ── Main editor ────────────────────────────────────────────────────────────────
export default function EditorClient({ store, initialDraft, storeTier, initialProducts }) {
  // buildConfig creates new render function references on every call (lock wrappers).
  // Memoize so Puck's block trees don't unmount/remount on every re-render.
  const config = useMemo(() => buildConfig({ storeTier }), [storeTier]);

  // Upgrade legacy (Puck 0.18 zones-based) drafts to the slots data model.
  const migratedDraft = useMemo(
    () => migratePageData(initialDraft, config) ?? { content: [], root: { props: {} } },
    [initialDraft, config],
  );

  // Custom "blocks" plugin replaces Puck's default drawer in the plugin rail.
  // Same name ("blocks") → Puck dedupes and ours wins. Passing outline too
  // controls the rail ORDER (Blocks first → it becomes the default panel).
  const plugins = useMemo(() => ([
    {
      name: 'blocks',
      label: 'Blocks',
      icon: <Blocks size={18} />,
      render: () => <BlocksPanel />,
    },
    outlinePlugin(),
  ]), []);

  const [puckData,     setPuckData]     = useState(migratedDraft);
  const [saving,       setSaving]       = useState(false);
  const [publishing,   setPublishing]   = useState(false);
  const [resetting,    setResetting]    = useState(false);
  const [lockedModal,  setLockedModal]  = useState(null);
  const [showReset,    setShowReset]    = useState(false);
  const [dirty,        setDirty]        = useState(false);
  const [viewport,     setViewport]     = useState('desktop');

  const autoSaveTimer  = useRef(null);
  const latestDataRef  = useRef(puckData);

  // ── Auto-save (5 s debounce) ──────────────────────────────────────────────
  const scheduleAutoSave = useCallback((data) => {
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      try {
        const result = await saveDraft(store._id, data);
        setDirty(false);
        if (result.lockedBlocks?.length > 0) {
          toast.warning(`${result.lockedBlocks.length} block(s) need a higher plan to publish.`, { duration: 3000 });
        }
      } catch { /* silent */ }
    }, 5_000);
  }, [store._id]);

  useEffect(() => () => clearTimeout(autoSaveTimer.current), []);

  // ── Save on page unload ───────────────────────────────────────────────────
  useEffect(() => {
    const handleUnload = () => {
      if (!dirty) return;
      try { saveDraft(store._id, latestDataRef.current); } catch { /* best effort */ }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [dirty, store._id]);

  const handleChange = useCallback((data) => {
    setPuckData(data);
    latestDataRef.current = data;
    setDirty(true);
    scheduleAutoSave(data);
  }, [scheduleAutoSave]);

  // ── Manual save ───────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    const tid = toast.loading('Saving draft…');
    try {
      const result = await saveDraft(store._id, puckData);
      setDirty(false);
      if (result.lockedBlocks?.length > 0) {
        toast.warning(`Draft saved — ${result.lockedBlocks.length} block(s) need a higher plan to publish.`, { id: tid });
      } else {
        toast.success('Draft saved.', { id: tid });
      }
    } catch {
      toast.error('Failed to save draft.', { id: tid });
    } finally {
      setSaving(false);
    }
  };

  // ── Preview — saves draft first ───────────────────────────────────────────
  const handlePreview = async () => {
    if (dirty) {
      try {
        await saveDraft(store._id, puckData);
        setDirty(false);
      } catch {
        toast.error('Could not save before preview.');
        return;
      }
    }
    window.open(`/store/${store.slug}?preview=draft`, '_blank', 'noopener');
  };

  // ── Publish ───────────────────────────────────────────────────────────────
  const handlePublish = async () => {
    const locked = findLockedBlocks(puckData, storeTier);
    if (locked.length > 0) { setLockedModal(locked); return; }
    setPublishing(true);
    const tid = toast.loading('Publishing…');
    try {
      await saveDraft(store._id, puckData);
      await publishPage(store._id);
      setDirty(false);
      toast.success('Store page published!', { id: tid });
    } catch (err) {
      const locked = err?.response?.data?.lockedBlocks;
      if (locked?.length) { setLockedModal(locked); toast.dismiss(tid); }
      else toast.error('Failed to publish.', { id: tid });
    } finally {
      setPublishing(false);
    }
  };

  const handleRemoveLocked = async () => {
    const locked = new Set(lockedModal);
    const removeFrom = (items) => (items ?? []).filter(b => !locked.has(b.type));
    const cleaned = {
      ...puckData,
      content: removeFrom(puckData.content),
      // Slots nest content inside props — strip locked blocks one level deep
      // (Columns / Tabs slots). Deeper nesting is blocked by slot allow-lists.
      ...(puckData.zones ? {
        zones: Object.fromEntries(Object.entries(puckData.zones).map(([k, v]) => [k, removeFrom(v)])),
      } : {}),
    };
    cleaned.content = cleaned.content.map(item => {
      const props = item.props ?? {};
      const nextProps = { ...props };
      for (const [key, val] of Object.entries(props)) {
        if (Array.isArray(val) && val.every(x => x && typeof x === 'object' && x.type && x.props)) {
          nextProps[key] = removeFrom(val);
        }
      }
      return { ...item, props: nextProps };
    });
    setPuckData(cleaned);
    latestDataRef.current = cleaned;
    setLockedModal(null);
    setPublishing(true);
    const tid = toast.loading('Publishing…');
    try {
      await saveDraft(store._id, cleaned);
      await publishPage(store._id);
      setDirty(false);
      toast.success('Store page published!', { id: tid });
    } catch {
      toast.error('Failed to publish.', { id: tid });
    } finally {
      setPublishing(false);
    }
  };

  // ── Reset ─────────────────────────────────────────────────────────────────
  const handleReset = async () => {
    setShowReset(false);
    setResetting(true);
    const tid = toast.loading('Resetting to default layout…');
    try {
      await resetPage(store._id);
      toast.success('Reset complete. Redirecting…', { id: tid });
      setTimeout(() => { window.location.href = `/store/${store.slug}`; }, 1000);
    } catch {
      toast.error('Failed to reset.', { id: tid });
      setResetting(false);
    }
  };

  return (
    <>
      {lockedModal  && <LockedBlocksModal lockedBlocks={lockedModal} onRemove={handleRemoveLocked} onUpgrade={() => { setLockedModal(null); window.open('/pricing', '_blank', 'noopener'); }} onClose={() => setLockedModal(null)} />}
      {showReset    && <ResetModal onConfirm={handleReset} onClose={() => setShowReset(false)} />}

      {/*
        position:fixed with explicit inset values guarantees the editor fills
        the full viewport regardless of the parent flex chain.
        top:64px sits flush below the 64px sticky site header (h-16).
      */}
      <div className="ta-editor" style={{ position: 'fixed', top: 64, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', zIndex: 10, background: 'hsl(var(--background))' }}>
        <StoreTierCtx.Provider value={storeTier}>
          <ViewportCtx.Provider value={viewport}>
            <StoreDataProvider store={store} products={initialProducts ?? []}>
              {/*
                Puck must wrap the toolbar so HistoryButtons can use the Puck
                API. The default layout is replaced: toolbar on top, Puck's
                plugin-rail layout fills the rest.
              */}
              <Puck
                config={config}
                data={puckData}
                onChange={handleChange}
                overrides={puckOverrides}
                plugins={plugins}
                metadata={{ store, products: initialProducts ?? [] }}
                iframe={{ enabled: false }}
              >
                {/* ── Toolbar ── */}
                <div className="flex items-center justify-between w-full px-3 border-b border-border bg-background gap-2 shrink-0" style={{ height: 44 }}>
                  {/* Left: store name + history + dirty state */}
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-sm truncate">{store.name}</span>
                    <span className="text-muted-foreground/40 text-xs">/</span>
                    <span className="text-xs text-muted-foreground">Store builder</span>
                    <HistoryButtons />
                    <span
                      title={dirty ? 'Unsaved changes' : 'All changes saved'}
                      style={{
                        width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                        background: dirty ? '#f5b14b' : '#34c98e',
                        transition: 'background .2s',
                      }}
                    />
                  </div>

                  {/* Center: viewport switcher */}
                  <div className="flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5">
                    {VIEWPORTS.map(({ key, Icon, label }) => (
                      <button
                        key={key}
                        onClick={() => setViewport(key)}
                        title={label}
                        className={`inline-flex items-center justify-center rounded-md p-1.5 transition-colors ${
                          viewport === key
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>

                  {/* Right: actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {/* Plan badge / upgrade entry point */}
                    <a
                      href="/pricing"
                      target="_blank"
                      rel="noopener"
                      title={storeTier === 'elite' ? 'You have the highest plan' : 'See plans & upgrade'}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors mr-1"
                      style={{
                        background: storeTier === 'elite' ? 'rgba(245,177,75,0.14)' : 'rgba(40,153,249,0.12)',
                        color: storeTier === 'elite' ? '#f5b14b' : '#5db1fa',
                      }}
                    >
                      <Crown className="h-3 w-3" />
                      <span className="hidden md:inline capitalize">{storeTier}</span>
                      {storeTier !== 'elite' && <span className="hidden lg:inline font-normal opacity-80">· Upgrade</span>}
                    </a>
                    <button
                      onClick={() => setShowReset(true)}
                      disabled={resetting}
                      title="Reset to default layout"
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors disabled:opacity-40"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                    <button
                      onClick={handlePreview}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                    >
                      <Eye className="h-3 w-3" />
                      <span className="hidden sm:inline">Preview</span>
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors disabled:opacity-50"
                    >
                      <Save className="h-3 w-3" />
                      <span className="hidden sm:inline">{saving ? 'Saving…' : 'Save'}</span>
                    </button>
                    <button
                      onClick={handlePublish}
                      disabled={publishing}
                      className="inline-flex items-center gap-1 rounded-md bg-primary text-primary-foreground px-2.5 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      <Globe className="h-3 w-3" />
                      {publishing ? 'Publishing…' : 'Publish'}
                    </button>
                  </div>
                </div>

                {/* ── Puck layout (plugin rail + canvas + fields) ── */}
                <div className="ta-layout-wrap" style={{ flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
                  <Puck.Layout />
                </div>
              </Puck>
            </StoreDataProvider>
          </ViewportCtx.Provider>
        </StoreTierCtx.Provider>
      </div>
    </>
  );
}
