'use client';
/**
 * Tabs — slot-based tab panels (tab0…tab4).
 * All panels are rendered and CSS-hidden (no conditional mount) so the editor
 * can drag into any panel and SSR output is stable. Like Columns, deleting a
 * tab keeps its slot data — re-adding the tab brings the content back.
 */
import { useState, useRef, useEffect } from 'react';
import { registerOverlayPortal } from '@puckeditor/core';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { resolveIcon, ICON_OPTIONS } from '../../lib/resolveIcon';

const SETTINGS = {
  accentColor: color('Accent color', { def: '#2899f9' }),
};

const MAX_TABS = 5;

function TabsBlock(props) {
  const { variant, tabs, settings, style, puck } = props;
  const s = gv(settings, defaultsFor(SETTINGS));
  const isEditor = puck?.isEditing;
  const [active, setActive] = useState(0);

  // In the editor, Puck's selection overlay swallows clicks — registering the
  // tab bar as an "overlay portal" lets the tab buttons stay clickable so you
  // can switch tabs and drop blocks into any panel.
  const tabBarRef = useRef(null);
  useEffect(() => {
    if (!isEditor || !tabBarRef.current) return;
    return registerOverlayPortal(tabBarRef.current, { disableDrag: true });
  }, [isEditor]);

  const defined = (tabs ?? []).filter(t => t?.label).slice(0, MAX_TABS);
  if (defined.length === 0) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ textAlign: 'center', padding: '36px 0', border: '2px dashed hsl(var(--border))', borderRadius: 12, color: 'hsl(var(--muted-foreground))', fontSize: 12.5 }}>
          Add tabs in the panel →
        </div>
      </SectionWrapper>
    ) : null;
  }

  const current = Math.min(active, defined.length - 1);
  const pills = variant === 'pills';

  return (
    <SectionWrapper style={style}>
      {/* Tab bar */}
      <div
        ref={tabBarRef}
        role="tablist"
        style={{
          display: 'flex', gap: pills ? 8 : 2, overflowX: 'auto',
          borderBottom: pills ? 'none' : '1px solid hsl(var(--border))',
          paddingBottom: pills ? 2 : 0,
          maskImage: 'linear-gradient(to right, #000 94%, transparent)',
        }}
      >
        {defined.map((tab, i) => {
          const Icon = tab.icon ? resolveIcon(tab.icon) : null;
          const isActive = i === current;
          return (
            <button
              key={i}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActive(i)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 7, flexShrink: 0,
                padding: pills ? '8px 18px' : '10px 16px',
                fontSize: 13, fontWeight: isActive ? 700 : 500,
                background: pills ? (isActive ? s.accentColor : 'hsl(var(--card))') : 'none',
                color: pills
                  ? (isActive ? '#fff' : 'hsl(var(--muted-foreground))')
                  : (isActive ? s.accentColor : 'hsl(var(--muted-foreground))'),
                // Longhands only (no `border` + `borderBottom` mixing)
                borderStyle: 'solid',
                borderWidth: pills ? 1 : '0 0 2px 0',
                borderColor: pills
                  ? (isActive ? s.accentColor : 'hsl(var(--border))')
                  : (isActive ? s.accentColor : 'transparent'),
                borderRadius: pills ? 999 : 0,
                marginBottom: pills ? 0 : -1,
                cursor: 'pointer', transition: 'color .12s, background .12s',
              }}
            >
              {Icon && <Icon size={13} />}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Panels — all rendered, inactive ones hidden via CSS */}
      <div style={{ marginTop: 18 }}>
        {Array.from({ length: MAX_TABS }).map((_, i) => {
          const SlotComp = props[`tab${i}`];
          if (i >= defined.length || typeof SlotComp !== 'function') return null;
          const hidden = i !== current;
          return (
            <div
              key={i}
              role="tabpanel"
              style={hidden ? { display: 'none' } : undefined}
            >
              <div style={isEditor ? { minHeight: 80, border: '1px dashed hsl(var(--border))', borderRadius: 8 } : undefined}>
                <SlotComp disallow={['Tabs', 'Columns']} minEmptyHeight={76} />
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Tabs',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'underline', label: 'Underline' },
        { value: 'pills',     label: 'Pills' },
      ],
    },
    tabs: {
      type: 'array',
      label: 'Tabs',
      max: MAX_TABS,
      getItemSummary: (item, i) => item.label || `Tab ${i + 1}`,
      defaultItemProps: { label: 'New tab', icon: '' },
      arrayFields: {
        label: { type: 'text', label: 'Label' },
        icon:  { type: 'select', label: 'Icon (optional)', options: [{ value: '', label: 'None' }, ...ICON_OPTIONS] },
      },
    },
    tab0: { type: 'slot' },
    tab1: { type: 'slot' },
    tab2: { type: 'slot' },
    tab3: { type: 'slot' },
    tab4: { type: 'slot' },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs(), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'underline',
    tabs: [{ label: 'Overview', icon: '' }, { label: 'Details', icon: '' }],
    tab0: [], tab1: [], tab2: [], tab3: [], tab4: [],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 40) }),
  },
  render: (props) => <TabsBlock {...props} />,
};
