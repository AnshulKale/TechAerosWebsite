'use client';
import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { group, txt, color, tog, defaultsFor } from '../../fields/Group';
import { gv, iconSel } from '../../fields/presets';
import { resolveIcon } from '../../lib/resolveIcon';
import { resolveBg } from '../../shared/SectionWrapper';

const CONTENT = {
  text: txt('Text', { def: '🎉 New assets just dropped!', maxLength: 140 }),
  icon: { ...iconSel('Icon'), def: 'megaphone' },
  dismissible: tog('Dismissible', { def: false }),
};

const APPEARANCE = {
  bgColor:   color('Background', { def: '#2899f9' }),
  textColor: color('Text color', { def: '#ffffff' }),
};

function AnnouncementBarBlock({ variant, content, appearance, puck, id }) {
  const c = gv(content, defaultsFor(CONTENT));
  const a = gv(appearance, defaultsFor(APPEARANCE));
  const isEditor = puck?.isEditing;

  // Dismissal is session-scoped and applied only after mount (no hydration mismatch).
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const storageKey = `ta-announce-${id ?? 'bar'}`;

  useEffect(() => {
    setMounted(true);
    try {
      if (sessionStorage.getItem(storageKey) === '1') setDismissed(true);
    } catch { /* private mode */ }
  }, [storageKey]);

  // Marquee falls back to static under prefers-reduced-motion (CSS handles it).
  if (!c.text) return null;
  if (!isEditor && mounted && dismissed) return null;

  const marquee = variant === 'marquee';
  const Icon = resolveIcon(c.icon);

  return (
    <div style={{
      ...resolveBg(a.bgColor), color: a.textColor,
      padding: '10px 16px', position: 'relative', overflow: 'hidden',
    }}>
      <style>{`
        @keyframes ta-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .ta-marquee-track { display: inline-flex; gap: 48px; white-space: nowrap; animation: ta-marquee 18s linear infinite; will-change: transform; }
        @media (prefers-reduced-motion: reduce) { .ta-marquee-track { animation: none; } }
      `}</style>

      {marquee ? (
        <div style={{ overflow: 'hidden' }}>
          <div className="ta-marquee-track">
            {[0, 1, 2, 3].map(i => (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600 }}>
                <Icon size={13} /> {c.text}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          fontSize: 12.5, fontWeight: 600, textAlign: 'center',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          <Icon size={13} style={{ flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.text}</span>
        </div>
      )}

      {c.dismissible && (
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            if (isEditor) return;
            setDismissed(true);
            try { sessionStorage.setItem(storageKey, '1'); } catch { /* ignore */ }
          }}
          style={{
            position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
            background: 'rgba(0,0,0,0.18)', border: 'none', borderRadius: 6,
            width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'inherit', cursor: 'pointer',
          }}
        >
          <X size={11} />
        </button>
      )}
    </div>
  );
}

export default {
  label: 'Announcement Bar',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'static',  label: 'Static' },
        { value: 'marquee', label: 'Scrolling marquee' },
      ],
    },
    content:    group('Content', CONTENT),
    appearance: group('Appearance', APPEARANCE),
  },
  defaultProps: {
    variant:    'static',
    content:    defaultsFor(CONTENT),
    appearance: defaultsFor(APPEARANCE),
  },
  render: (props) => <AnnouncementBarBlock {...props} />,
};
