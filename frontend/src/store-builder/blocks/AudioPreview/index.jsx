'use client';
import { useState, useRef, useEffect } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, tog, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Play, Pause, Volume2, Music } from 'lucide-react';

const AUDIO_RE = /^https:\/\/.+\.(mp3|ogg|wav|flac)(\?.*)?$/i;

const CONTENT = {
  title:        txt('Title', { def: '', maxLength: 60 }),
  src:          txt('Audio URL', { def: '', placeholder: 'https://…/track.mp3' }),
  showDuration: tog('Show duration', { def: true }),
  accentColor:  color('Accent color', { def: '#2899f9' }),
};

const fmt = (sec) => {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

function Player({ c, minimal }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [vol, setVol] = useState(1);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setTime(a.currentTime);
    const onMeta = () => setDur(a.duration);
    const onEnd = () => setPlaying(false);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('ended', onEnd);
    };
  }, []);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else { a.play(); setPlaying(true); }
  };

  const seek = (e) => {
    const a = audioRef.current;
    if (!a || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - rect.left) / rect.width) * dur;
  };

  const playBtn = (size) => (
    <button
      type="button"
      aria-label={playing ? 'Pause' : 'Play'}
      onClick={toggle}
      onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); toggle(); } }}
      style={{
        width: size, height: size, borderRadius: '50%', border: 'none', cursor: 'pointer',
        background: c.accentColor, color: '#fff', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: `0 6px 20px ${c.accentColor}55`,
      }}
    >
      {playing ? <Pause size={size * 0.42} fill="#fff" /> : <Play size={size * 0.42} fill="#fff" style={{ marginLeft: 2 }} />}
    </button>
  );

  if (minimal) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '8px 16px 8px 8px', borderRadius: 999, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', maxWidth: '100%' }}>
        <audio ref={audioRef} src={c.src} preload="metadata" />
        {playBtn(32)}
        <span style={{ fontSize: 12.5, fontWeight: 600, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {c.title || 'Audio preview'}
        </span>
        {c.showDuration && <span style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>{fmt(dur)}</span>}
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: 720, margin: '0 auto', borderRadius: 16, padding: '18px 20px',
      background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
      display: 'flex', alignItems: 'center', gap: 16,
    }}>
      <audio ref={audioRef} src={c.src} preload="metadata" />
      {playBtn(44)}
      <div style={{ flex: 1, minWidth: 0 }}>
        {c.title && <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</p>}
        <div
          role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(time)}
          onClick={seek}
          style={{ height: 7, borderRadius: 99, background: 'hsl(var(--muted))', cursor: 'pointer', position: 'relative' }}
        >
          <div style={{ position: 'absolute', inset: 0, width: dur ? `${(time / dur) * 100}%` : 0, borderRadius: 99, background: c.accentColor }} />
        </div>
        {c.showDuration && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10.5, color: 'hsl(var(--muted-foreground))' }}>
            <span>{fmt(time)}</span><span>{fmt(dur)}</span>
          </div>
        )}
      </div>
      <div className="hidden sm:flex" style={{ alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <Volume2 size={13} style={{ color: 'hsl(var(--muted-foreground))' }} />
        <input
          type="range" min={0} max={1} step={0.05} value={vol} aria-label="Volume"
          onChange={e => {
            const v = parseFloat(e.target.value);
            setVol(v);
            if (audioRef.current) audioRef.current.volume = v;
          }}
          style={{ width: 64, accentColor: c.accentColor }}
        />
      </div>
    </div>
  );
}

function AudioPreviewBlock({ variant, content, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const isEditor = puck?.isEditing;
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!AUDIO_RE.test(c.src ?? '')) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '36px 16px', border: '2px dashed hsl(var(--border))', borderRadius: 12, color: 'hsl(var(--muted-foreground))', fontSize: 12.5 }}>
          <Music size={16} />
          {c.src ? 'URL must be https and end in .mp3 / .ogg / .wav / .flac' : 'Paste an audio file URL in the panel →'}
        </div>
      </SectionWrapper>
    ) : null;
  }

  return (
    <SectionWrapper style={style}>
      <div style={{ textAlign: variant === 'minimal' ? 'center' : undefined }}>
        {mounted
          ? <Player c={c} minimal={variant === 'minimal'} />
          : <div style={{ height: variant === 'minimal' ? 48 : 84 }} aria-hidden="true" />}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Audio Preview',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'waveform', label: 'Full player card' },
        { value: 'minimal',  label: 'Minimal pill' },
      ],
    },
    content: group('Audio', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'waveform',
    content: defaultsFor(CONTENT),
    style:   styleDefaults({ padding: padHV(24, 32) }),
  },
  render: (props) => <AudioPreviewBlock {...props} />,
};
