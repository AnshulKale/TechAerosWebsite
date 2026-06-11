'use client';
import { useState, useEffect } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Timer } from 'lucide-react';

const CONTENT = {
  title:       txt('Title', { def: 'Limited-Time Offer', maxLength: 60 }),
  expiredText: txt('Expired text', { def: 'This offer has ended', maxLength: 80 }),
  ctaLabel:    txt('Button label', { def: 'Grab the Deal', maxLength: 24 }),
  ctaHref:     txt('Button link', { def: '' }),
  accentColor: color('Accent color', { def: '#f5b14b' }),
};

function remaining(endsAt) {
  const end = new Date(endsAt).getTime();
  if (isNaN(end)) return null;
  const diff = end - Date.now();
  if (diff <= 0) return { expired: true };
  const s = Math.floor(diff / 1000);
  return {
    expired: false,
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

function Digits({ value, label, accent }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="ta-cd-digit" style={{
        minWidth: 52, padding: '10px 8px', borderRadius: 10,
        background: 'rgba(0,0,0,0.35)', border: `1px solid ${accent}40`,
        fontVariantNumeric: 'tabular-nums',
        fontSize: 'clamp(1.2rem,3vw,1.7rem)', fontWeight: 800, color: '#fff',
      }}>
        {String(value).padStart(2, '0')}
      </div>
      <span style={{ fontSize: 9.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.55)', display: 'block', marginTop: 5 }}>
        {label}
      </span>
    </div>
  );
}

function CountdownDealBlock({ variant, endsAt, content, style, puck }) {
  const c = { ...gv(content, defaultsFor(CONTENT)), endsAt };
  const isEditor = puck?.isEditing;

  // SSR renders the static target date; ticking starts after mount.
  const [mounted, setMounted] = useState(false);
  const [, force] = useState(0);
  useEffect(() => {
    setMounted(true);
    const t = setInterval(() => force(x => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const hasDate = c.endsAt && !isNaN(new Date(c.endsAt).getTime());
  if (!hasDate) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '36px 16px', border: '2px dashed hsl(var(--border))', borderRadius: 12, color: 'hsl(var(--muted-foreground))', fontSize: 12.5 }}>
          <Timer size={16} /> Set an end date in the panel →
        </div>
      </SectionWrapper>
    ) : null;
  }

  const r = mounted ? remaining(c.endsAt) : null;
  const expired = r?.expired;

  const s = style ?? {};
  const bg = s.bgColor && s.bgColor !== 'transparent'
    ? s.bgColor
    : 'linear-gradient(120deg, #1a1325 0%, #251a30 60%, #1a1325 100%)';

  const safeHref = !c.ctaHref || c.ctaHref.startsWith('#') || c.ctaHref.startsWith('/') || c.ctaHref.startsWith('https://') ? c.ctaHref : '';

  const timer = expired ? (
    <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.8)' }}>{c.expiredText}</p>
  ) : (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
      {mounted && r ? (
        <>
          {r.d > 0 && <Digits value={r.d} label="days" accent={c.accentColor} />}
          <Digits value={r.h} label="hrs" accent={c.accentColor} />
          <Digits value={r.m} label="min" accent={c.accentColor} />
          <Digits value={r.s} label="sec" accent={c.accentColor} />
        </>
      ) : (
        <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
          Ends {new Date(c.endsAt).toLocaleDateString()}
        </p>
      )}
    </div>
  );

  const cta = !expired && c.ctaLabel && (
    <a
      href={safeHref || '#'}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        background: c.accentColor, color: '#1a1004', textDecoration: 'none',
        fontSize: 13.5, fontWeight: 800, padding: '11px 24px', borderRadius: 10,
        boxShadow: `0 8px 28px ${c.accentColor}55`,
      }}
    >
      {c.ctaLabel}
    </a>
  );

  if (variant === 'card') {
    return (
      <SectionWrapper style={{ ...s, bgColor: 'transparent' }}>
        <div style={{
          maxWidth: 480, margin: '0 auto', textAlign: 'center',
          background: bg, borderRadius: 20, padding: '36px 28px',
          border: `1px solid ${c.accentColor}33`,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
        }}>
          <h2 style={{ margin: 0, color: '#fff', fontWeight: 800, fontSize: 'clamp(1.2rem,2.4vw,1.55rem)' }}>{c.title}</h2>
          {timer}
          {cta}
        </div>
      </SectionWrapper>
    );
  }

  // banner — three clearly separated zones (title / timer / button) that
  // wrap as whole units instead of piling on top of each other.
  return (
    <SectionWrapper style={{ ...s, bgColor: 'transparent' }}>
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center',
          rowGap: 24, columnGap: 36,
          background: bg, borderRadius: 16, padding: '28px 32px',
          borderWidth: 1, borderStyle: 'solid', borderColor: `${c.accentColor}33`,
        }}
      >
        <div style={{ flex: '1 1 220px', minWidth: 200, textAlign: 'center' }}>
          <h2 style={{ margin: 0, color: '#fff', fontWeight: 800, fontSize: 'clamp(1.1rem,2.2vw,1.45rem)' }}>{c.title}</h2>
        </div>
        <div style={{ flex: '0 0 auto' }}>{timer}</div>
        {cta && <div style={{ flex: '0 0 auto' }}>{cta}</div>}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Countdown Deal',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'banner', label: 'Banner strip' },
        { value: 'card',   label: 'Centered card' },
      ],
    },
    endsAt: {
      type: 'custom',
      label: 'Ends at',
      render: ({ value, onChange }) => (
        <div style={{ padding: '8px 12px' }}>
          <label style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))', display: 'block', marginBottom: 4 }}>Deal ends at</label>
          <input
            type="datetime-local"
            value={value ?? ''}
            onChange={e => onChange(e.target.value)}
            style={{
              width: '100%', height: 26, padding: '0 7px', fontSize: 11.5,
              background: 'hsl(var(--input))', color: 'hsl(var(--foreground))',
              border: '1px solid hsl(var(--border))', borderRadius: 6, outline: 'none',
              colorScheme: 'dark',
            }}
          />
        </div>
      ),
    },
    content: group('Content', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'banner',
    endsAt: '',
    content: defaultsFor(CONTENT),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <CountdownDealBlock {...props} />,
};
