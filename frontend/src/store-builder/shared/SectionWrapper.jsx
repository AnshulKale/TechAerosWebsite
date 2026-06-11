/**
 * SectionWrapper
 *
 * Consistent full-bleed section shell used by every block:
 * background (solid OR linear-gradient) spans the full width, while the
 * inner content rail is centered with a max width.
 *
 * Accepts the grouped `style` value produced by the shared style group
 * (see fields/presets.js):
 *
 *   { bgColor, padding: {mode,...}, radius, maxWidth }
 *
 * Legacy props (padding object at top level / paddingX / paddingY / bgColor)
 * are still honoured so pre-redesign data renders without crashing.
 */
import { resolvePadding } from '@/store-builder/fields/PaddingField';

export function resolveBg(bgColor) {
  if (!bgColor || bgColor === 'transparent') return {};
  if (String(bgColor).startsWith('linear-gradient')) return { background: bgColor };
  return { backgroundColor: bgColor };
}

/**
 * resolveBackground({ bgColor, bgImage, bgFit }) → CSS background styles.
 * Image layers ON TOP of the color/gradient. `repeat` tiles the image at
 * natural size (for patterns); cover/contain stretch a single image.
 * Only https URLs are honoured.
 */
export function resolveBackground({ bgColor, bgImage, bgFit = 'cover' } = {}) {
  const safeImage = typeof bgImage === 'string' && /^https:\/\//.test(bgImage) ? bgImage : null;
  if (!safeImage) return resolveBg(bgColor);

  const isGradient = String(bgColor ?? '').startsWith('linear-gradient');
  const layers = [`url("${safeImage}")`, ...(isGradient ? [bgColor] : [])];

  return {
    backgroundImage: layers.join(', '),
    backgroundSize: bgFit === 'repeat' ? 'auto' : bgFit,
    backgroundRepeat: bgFit === 'repeat' ? 'repeat' : 'no-repeat',
    backgroundPosition: 'center',
    ...(!isGradient && bgColor && bgColor !== 'transparent' ? { backgroundColor: bgColor } : {}),
  };
}

export default function SectionWrapper({
  style: styleGroup,
  // legacy fallbacks
  padding,
  paddingX = 24,
  paddingY = 48,
  bgColor = 'transparent',
  children,
  className = '',
}) {
  const s = styleGroup ?? {};
  const pad = resolvePadding(s.padding ?? padding, paddingX, paddingY);
  const bg = resolveBackground({ bgColor: s.bgColor ?? bgColor, bgImage: s.bgImage, bgFit: s.bgFit });
  const maxWidth = s.maxWidth || 1200;
  const radius = s.radius || 0;

  return (
    <section
      className={`w-full ${className}`}
      style={{
        paddingTop: pad.paddingTop,
        paddingRight: pad.paddingRight,
        paddingBottom: pad.paddingBottom,
        paddingLeft: pad.paddingLeft,
        borderRadius: radius || undefined,
        ...bg,
      }}
    >
      <div className="mx-auto w-full" style={{ maxWidth }}>
        {children}
      </div>
    </section>
  );
}
