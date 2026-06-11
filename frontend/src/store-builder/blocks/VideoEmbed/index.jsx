'use client';
import { useState } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, slider, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Play, TriangleAlert } from 'lucide-react';

/** Parse a YouTube/Vimeo URL → { embed, thumb } or null if not allowed. */
function parseVideoUrl(url) {
  if (typeof url !== 'string') return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,20})/);
  if (yt) {
    return {
      embed: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1`,
      thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`,
    };
  }
  const vm = url.match(/vimeo\.com\/(\d{6,12})/);
  if (vm) {
    return { embed: `https://player.vimeo.com/video/${vm[1]}?autoplay=1`, thumb: null };
  }
  return null;
}

const CONTENT = {
  url:      txt('Video URL', { def: '', placeholder: 'YouTube or Vimeo URL' }),
  title:    txt('Title', { def: '', maxLength: 80 }),
  maxWidth: slider('Max width', 320, 1280, 20, 'px', { def: 880 }),
  rounded:  slider('Corner radius', 0, 28, 2, 'px', { def: 16 }),
  accentColor: color('Accent glow', { def: '#2899f9' }),
};

function VideoEmbedBlock({ variant, content, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const isEditor = puck?.isEditing;
  const [playing, setPlaying] = useState(false);
  const video = parseVideoUrl(c.url);

  if (!video) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center',
          padding: '40px 16px', border: '2px dashed hsl(var(--border))', borderRadius: 12,
          color: 'hsl(var(--muted-foreground))', fontSize: 12.5,
        }}>
          <TriangleAlert size={16} />
          {c.url ? 'Only YouTube and Vimeo URLs are supported.' : 'Paste a YouTube or Vimeo URL in the panel →'}
        </div>
      </SectionWrapper>
    ) : null;
  }

  const cinematic = variant === 'cinematic';

  return (
    <SectionWrapper style={style}>
      <div style={{ maxWidth: c.maxWidth, margin: '0 auto' }}>
        <div style={{
          position: 'relative', aspectRatio: '16/9', borderRadius: c.rounded, overflow: 'hidden',
          background: '#05080f',
          ...(cinematic ? {
            boxShadow: `0 0 0 1px ${c.accentColor}33, 0 18px 70px ${c.accentColor}2e`,
          } : {}),
        }}>
          {playing && !isEditor ? (
            <iframe
              src={video.embed}
              title={c.title || 'Video'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
            />
          ) : (
            // Lazy facade — static thumbnail + play button; iframe loads on click.
            <button
              type="button"
              aria-label="Play video"
              onClick={() => !isEditor && setPlaying(true)}
              style={{ position: 'absolute', inset: 0, width: '100%', border: 'none', cursor: 'pointer', background: 'transparent', padding: 0 }}
            >
              {video.thumb && (
                <img src={video.thumb} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: cinematic ? 'brightness(0.7)' : 'brightness(0.85)' }} />
              )}
              {cinematic && (
                <span style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)' }} />
              )}
              <span style={{
                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
                width: 64, height: 64, borderRadius: '50%',
                background: c.accentColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 10px 36px ${c.accentColor}66`,
              }}>
                <Play size={24} fill="#fff" style={{ color: '#fff', marginLeft: 3 }} />
              </span>
            </button>
          )}
        </div>
        {cinematic && c.title && (
          <p style={{ margin: '12px 0 0', textAlign: 'center', fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>{c.title}</p>
        )}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Video Embed',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'plain',     label: 'Plain' },
        { value: 'cinematic', label: 'Cinematic glow' },
      ],
    },
    content: group('Video', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'plain',
    content: defaultsFor(CONTENT),
    style:   styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <VideoEmbedBlock {...props} />,
};
