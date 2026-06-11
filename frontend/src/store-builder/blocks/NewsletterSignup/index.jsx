'use client';
import { useState } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import api from '@/lib/api';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';
import { group, txt, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Mail, CheckCircle2 } from 'lucide-react';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CONTENT = {
  title:          txt('Title', { def: 'Get notified on new drops', maxLength: 60 }),
  subtitle:       txt('Subtitle', { def: '', maxLength: 120 }),
  buttonLabel:    txt('Button label', { def: 'Subscribe', maxLength: 20 }),
  placeholder:    txt('Input placeholder', { def: 'you@email.com', maxLength: 40 }),
  successMessage: txt('Success message', { def: "You're in! 🎉", maxLength: 60 }),
  accentColor:    color('Accent color', { def: '#2899f9' }),
};

function SignupForm({ c, storeId, isEditor, stacked }) {
  const [email, setEmail] = useState('');
  const [hp, setHp] = useState(''); // honeypot
  const [state, setState] = useState('idle'); // idle | pending | done | already | error

  const submit = async (e) => {
    e.preventDefault();
    if (isEditor || state === 'pending') return;
    if (hp) return; // bot
    if (!EMAIL_RE.test(email)) { setState('error'); return; }
    setState('pending');
    try {
      await api.post(`/stores/${storeId}/subscribers`, { email });
      setState('done');
    } catch (err) {
      if (err?.response?.status === 409) setState('already');
      else setState('error');
    }
  };

  if (state === 'done' || state === 'already') {
    return (
      <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center', fontSize: 13.5, fontWeight: 600, color: '#34c98e' }}>
        <CheckCircle2 size={16} />
        {state === 'done' ? c.successMessage : "You're already subscribed!"}
      </p>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: stacked ? 'column' : undefined, gap: 8, width: '100%', maxWidth: 420 }} className={stacked ? '' : 'flex-col sm:flex-row flex'}>
      {/* Honeypot — hidden from humans */}
      <input type="text" value={hp} onChange={e => setHp(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
      <input
        type="email"
        required
        value={email}
        placeholder={c.placeholder}
        onChange={e => { setEmail(e.target.value); if (state === 'error') setState('idle'); }}
        style={{
          flex: 1, minWidth: 0, height: 42, padding: '0 14px', fontSize: 13,
          background: 'hsl(var(--input))', color: 'hsl(var(--foreground))',
          border: `1px solid ${state === 'error' ? '#e5484d' : 'hsl(var(--border))'}`,
          borderRadius: 10, outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={state === 'pending'}
        style={{
          height: 42, padding: '0 22px', borderRadius: 10, border: 'none', cursor: 'pointer',
          background: c.accentColor, color: '#fff', fontSize: 13, fontWeight: 700,
          opacity: state === 'pending' ? 0.6 : 1, flexShrink: 0,
        }}
      >
        {state === 'pending' ? 'Subscribing…' : c.buttonLabel}
      </button>
      {state === 'error' && (
        <p style={{ margin: 0, fontSize: 11.5, color: '#e5484d', flexBasis: '100%' }}>Please enter a valid email address.</p>
      )}
    </form>
  );
}

function NewsletterSignupBlock({ variant, content, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const { store } = useStoreData();
  const isEditor = puck?.isEditing;

  const header = (
    <>
      {c.title && (
        <h2 style={{ margin: 0, fontSize: 'clamp(1.15rem,2.2vw,1.5rem)', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 10, justifyContent: variant === 'card' ? 'center' : undefined }}>
          <Mail size={18} style={{ color: c.accentColor }} /> {c.title}
        </h2>
      )}
      {c.subtitle && <p style={{ margin: '6px 0 0', fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>{c.subtitle}</p>}
    </>
  );

  if (variant === 'card') {
    return (
      <SectionWrapper style={style}>
        <div style={{
          maxWidth: 480, margin: '0 auto', textAlign: 'center',
          background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
          borderRadius: 18, padding: '34px 28px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18,
        }}>
          <div>{header}</div>
          <SignupForm c={c} storeId={store?._id} isEditor={isEditor} stacked />
        </div>
      </SectionWrapper>
    );
  }

  // inline strip
  return (
    <SectionWrapper style={style}>
      <div
        className="flex flex-col md:flex-row md:items-center justify-between"
        style={{ gap: 18, padding: '22px 26px', borderRadius: 16, border: `1px solid ${c.accentColor}33`, background: `linear-gradient(100deg, ${c.accentColor}14, transparent 70%)` }}
      >
        <div>{header}</div>
        <SignupForm c={c} storeId={store?._id} isEditor={isEditor} />
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Newsletter Signup',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'inline', label: 'Inline strip' },
        { value: 'card',   label: 'Centered card' },
      ],
    },
    content: group('Content', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'inline',
    content: defaultsFor(CONTENT),
    style:   styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <NewsletterSignupBlock {...props} />,
};
