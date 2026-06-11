'use client';
/**
 * 3D Model Viewer — wraps Google's <model-viewer> web component.
 * The script is lazy-loaded only when this block mounts on the live page.
 * In the EDITOR we render a lightweight placeholder (the full viewer is too
 * heavy to run inside the canvas).
 */
import { useState, useEffect } from 'react';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, tog, slider, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Box } from 'lucide-react';

const GLB_RE = /^https:\/\/.+\.(glb|gltf)(\?.*)?$/i;
const MV_SRC = 'https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js';

const CONTENT = {
  src:            txt('Model URL (.glb / .gltf)', { def: '', placeholder: 'https://…/model.glb' }),
  alt:            txt('Description', { def: '', maxLength: 80 }),
  autoRotate:     tog('Auto rotate', { def: true }),
  cameraControls: tog('Camera controls', { def: true }),
  height:         slider('Height', 240, 720, 20, 'px', { def: 480 }),
  accentColor:    color('Accent color', { def: '#2899f9' }),
};

let mvLoaded = false;
function useModelViewerScript(enabled) {
  const [ready, setReady] = useState(mvLoaded);
  useEffect(() => {
    if (!enabled || mvLoaded) return;
    if (document.querySelector(`script[src="${MV_SRC}"]`)) { mvLoaded = true; setReady(true); return; }
    const sc = document.createElement('script');
    sc.type = 'module';
    sc.src = MV_SRC;
    sc.onload = () => { mvLoaded = true; setReady(true); };
    document.head.appendChild(sc);
  }, [enabled]);
  return ready;
}

function ModelViewerBlock({ variant, content, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const isEditor = puck?.isEditing;
  const valid = GLB_RE.test(c.src ?? '');
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const ready = useModelViewerScript(valid && mounted && !isEditor);

  if (!valid) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 200, border: '2px dashed hsl(var(--border))', borderRadius: 14, color: 'hsl(var(--muted-foreground))' }}>
          <Box size={30} strokeWidth={1.4} />
          <span style={{ fontSize: 12 }}>{c.src ? 'URL must be https and end in .glb or .gltf' : 'Paste a .glb / .gltf URL in the panel →'}</span>
        </div>
      </SectionWrapper>
    ) : null;
  }

  const frame = {
    height: `max(300px, ${c.height}px)`,
    borderRadius: 16, overflow: 'hidden',
    background: 'radial-gradient(ellipse at 50% 40%, #18233a 0%, #0a111f 100%)',
    border: '1px solid hsl(var(--border))',
    position: 'relative',
  };

  // Editor preview placeholder (viewer too heavy for the canvas)
  if (isEditor) {
    return (
      <SectionWrapper style={style}>
        <div style={frame}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'hsl(var(--muted-foreground))' }}>
            <Box size={42} strokeWidth={1.2} style={{ color: c.accentColor }} />
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>3D model preview renders on the live page</span>
            <span style={{ fontSize: 11, opacity: 0.7, maxWidth: 320, textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '90%' }}>{c.src}</span>
          </div>
        </div>
        {variant === 'showcase' && c.alt && (
          <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: 12.5, color: 'hsl(var(--muted-foreground))' }}>{c.alt}</p>
        )}
      </SectionWrapper>
    );
  }

  return (
    <SectionWrapper style={style}>
      <div style={frame}>
        {mounted && ready ? (
          <model-viewer
            src={c.src}
            alt={c.alt || '3D model'}
            {...(c.autoRotate ? { 'auto-rotate': '' } : {})}
            {...(c.cameraControls ? { 'camera-controls': '' } : {})}
            ar-status="not-presenting"
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 12.5 }}>
            Loading 3D viewer…
          </div>
        )}
      </div>
      {variant === 'showcase' && c.alt && (
        <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: 12.5, color: 'hsl(var(--muted-foreground))' }}>{c.alt}</p>
      )}
    </SectionWrapper>
  );
}

export default {
  label: '3D Model Viewer',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'plain',    label: 'Plain viewer' },
        { value: 'showcase', label: 'Showcase with caption' },
      ],
    },
    content: group('Model', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'plain',
    content: defaultsFor(CONTENT),
    style:   styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <ModelViewerBlock {...props} />,
};
