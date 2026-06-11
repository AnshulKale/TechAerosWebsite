'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { assetUrl } from '@/lib/assetUrl';
import { useStoreData } from '@/store-builder/lib/StoreDataContext';
import { group, area, tog, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ avatarUrl, name, size = 96, border = false, ringColor }) {
  const src = assetUrl(avatarUrl);
  const initials = (name ?? '?').slice(0, 2).toUpperCase();
  const base = {
    width: size, height: size, borderRadius: '50%', flexShrink: 0, objectFit: 'cover',
    boxShadow: border ? `0 0 0 4px ${ringColor || 'rgba(255,255,255,0.12)'}` : undefined,
  };
  if (!src) {
    return (
      <div style={{
        ...base, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'hsl(var(--primary))', opacity: 0.85,
        fontSize: size * 0.36, fontWeight: 700, color: '#fff',
      }}>
        {initials}
      </div>
    );
  }
  return <img src={src} alt={name} onError={e => { e.currentTarget.style.display='none'; }} style={base} />;
}

// ── Stat chip ─────────────────────────────────────────────────────────────────
function Stat({ value, label }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <p style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{value}</p>
      <p style={{ fontSize: '0.7rem', opacity: 0.55, margin: 0 }}>{label}</p>
    </div>
  );
}

function Stats({ store }) {
  if (!store?.stats) return null;
  return (
    <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', justifyContent: 'center' }}>
      {store.stats.products != null && <Stat value={store.stats.products} label="Products" />}
      {store.stats.sales    != null && <Stat value={store.stats.sales}    label="Sales" />}
      {store.stats.rating   != null && <Stat value={store.stats.rating?.toFixed(1)} label="Rating" />}
    </div>
  );
}

// ── Variants ──────────────────────────────────────────────────────────────────

/** card — centered, avatar + bio + stats */
function CardVariant({ store, bio, showAvatar, showStats, padding, bgColor, ringColor }) {
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16, maxWidth: 480, margin: '0 auto' }}>
        {showAvatar && <Avatar avatarUrl={store?.avatarUrl} name={store?.name} size={96} border ringColor={ringColor} />}
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>{store?.name ?? 'Your Store'}</h2>
          {bio && <p style={{ margin: '8px 0 0', fontSize: '0.9rem', opacity: 0.7, lineHeight: 1.7 }}>{bio}</p>}
        </div>
        {showStats && <Stats store={store} />}
      </div>
    </SectionWrapper>
  );
}

/** inline — avatar left, text center, stats right */
function InlineVariant({ store, bio, showAvatar, showStats, padding, bgColor }) {
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
        {showAvatar && <Avatar avatarUrl={store?.avatarUrl} name={store?.name} size={72} />}
        <div style={{ flex: 1, minWidth: 200 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>{store?.name ?? 'Your Store'}</h2>
          {bio && <p style={{ margin: '6px 0 0', fontSize: '0.9rem', opacity: 0.7, lineHeight: 1.6 }}>{bio}</p>}
        </div>
        {showStats && store?.stats && (
          <div style={{ display: 'flex', gap: 24 }}>
            {store.stats.products != null && <Stat value={store.stats.products} label="Products" />}
            {store.stats.sales    != null && <Stat value={store.stats.sales}    label="Sales" />}
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}

/** cover — banner strip, avatar overlaps bottom edge, info below */
function CoverVariant({ store, bio, showAvatar, showStats, padding, bgColor }) {
  const bannerSrc = assetUrl(store?.bannerUrl);
  return (
    <div>
      {/* Banner strip */}
      <div style={{ width: '100%', height: 200, background: '#111827', overflow: 'hidden', position: 'relative' }}>
        {bannerSrc
          ? <img src={bannerSrc} alt="banner" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg,#1e1b4b,#0f172a)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.5, fontSize: 13 }}>Banner — set in Store Settings</div>
        }
      </div>
      <SectionWrapper padding={padding} bgColor={bgColor}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12, marginTop: -52 }}>
          {showAvatar && (
            <div style={{ padding: 3, background: bgColor === 'transparent' ? 'hsl(var(--background))' : bgColor, borderRadius: '50%' }}>
              <Avatar avatarUrl={store?.avatarUrl} name={store?.name} size={88} />
            </div>
          )}
          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>{store?.name ?? 'Your Store'}</h2>
          {bio && <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.7, maxWidth: 420, lineHeight: 1.6 }}>{bio}</p>}
          {showStats && <Stats store={store} />}
        </div>
      </SectionWrapper>
    </div>
  );
}

/** hero — full-width gradient/banner background, large name overlaid */
function HeroVariant({ store, bio, showAvatar, showStats, accentColor, padding, ringColor }) {
  const bannerSrc  = assetUrl(store?.bannerUrl);
  const fallbackBg = `linear-gradient(135deg,${accentColor}cc 0%,${accentColor}44 100%)`;
  return (
    <div style={{ position: 'relative', width: '100%', minHeight: 320, overflow: 'hidden' }}>
      {/* Background */}
      {bannerSrc
        ? <img src={bannerSrc} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        : <div style={{ position: 'absolute', inset: 0, background: fallbackBg }} />
      }
      {/* Scrim */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom,rgba(0,0,0,0.3) 0%,rgba(0,0,0,0.72) 100%)' }} />
      {/* Content */}
      <div style={{
        position: 'relative', zIndex: 1, color: '#fff',
        paddingLeft: padding?.h ?? 24, paddingRight: padding?.h ?? 24,
        paddingTop: 72, paddingBottom: 64,
        display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16,
      }}>
        {showAvatar && <Avatar avatarUrl={store?.avatarUrl} name={store?.name} size={80} border ringColor={ringColor} />}
        <h1 style={{ margin: 0, fontSize: 'clamp(2rem,5vw,3.2rem)', fontWeight: 800, lineHeight: 1.1 }}>{store?.name ?? 'Your Store'}</h1>
        {bio && <p style={{ margin: 0, fontSize: '1rem', opacity: 0.82, maxWidth: 520, lineHeight: 1.65 }}>{bio}</p>}
        {showStats && store?.stats && (
          <div style={{ display: 'flex', gap: 28, marginTop: 8 }}>
            {store.stats.products != null && <Stat value={store.stats.products} label="Products" />}
            {store.stats.sales    != null && <Stat value={store.stats.sales}    label="Sales" />}
            {store.stats.rating   != null && <Stat value={store.stats.rating?.toFixed(1)} label="Rating" />}
          </div>
        )}
      </div>
    </div>
  );
}

/** split — avatar + short info left, description right (editorial layout) */
function SplitVariant({ store, bio, showAvatar, showStats, accentColor, padding, bgColor, ringColor }) {
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
        {/* Left */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, flex: '0 0 200px' }}>
          {showAvatar && <Avatar avatarUrl={store?.avatarUrl} name={store?.name} size={112} border ringColor={ringColor} />}
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{store?.name ?? 'Your Store'}</h2>
          </div>
          {showStats && store?.stats && (
            <div style={{ display: 'flex', gap: 20 }}>
              {store.stats.products != null && <Stat value={store.stats.products} label="Products" />}
              {store.stats.sales    != null && <Stat value={store.stats.sales}    label="Sales" />}
            </div>
          )}
        </div>
        {/* Right */}
        <div style={{ flex: 1, minWidth: 220 }}>
          {bio && (
            <p style={{
              margin: 0, fontSize: '1.05rem', lineHeight: 1.75, opacity: 0.8,
              borderLeft: `3px solid ${accentColor}`,
              paddingLeft: 20,
            }}>
              {bio}
            </p>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}

/** profile — large centered avatar, stats row, bio below (Instagram-style) */
function ProfileVariant({ store, bio, showAvatar, showStats, accentColor, padding, bgColor }) {
  return (
    <SectionWrapper padding={padding} bgColor={bgColor}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
        {showAvatar && (
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute', inset: -3,
              background: `linear-gradient(135deg,${accentColor},#ec4899)`,
              borderRadius: '50%',
              zIndex: 0,
            }} />
            <div style={{ position: 'relative', zIndex: 1, background: 'hsl(var(--background))', borderRadius: '50%', padding: 3 }}>
              <Avatar avatarUrl={store?.avatarUrl} name={store?.name} size={108} />
            </div>
          </div>
        )}
        <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>{store?.name ?? 'Your Store'}</h2>
        {showStats && store?.stats && (
          <div style={{ display: 'flex', gap: 36, padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.07)', borderBottom: '1px solid rgba(255,255,255,0.07)', width: '100%', justifyContent: 'center' }}>
            {store.stats.products != null && <Stat value={store.stats.products} label="Products" />}
            {store.stats.sales    != null && <Stat value={store.stats.sales}    label="Sales" />}
            {store.stats.rating   != null && <Stat value={store.stats.rating?.toFixed(1)} label="Rating" />}
          </div>
        )}
        {bio && <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.72, lineHeight: 1.75 }}>{bio}</p>}
      </div>
    </SectionWrapper>
  );
}

// ── Block component ───────────────────────────────────────────────────────────
const CONTENT = {
  bioOverride: area('Custom bio', { def: '', maxLength: 500, help: 'Leave blank to use your store description' }),
  showAvatar:  tog('Show avatar', { def: true }),
  showStats:   tog('Show stats',  { def: true }),
  accentColor: color('Accent color', { def: '#2899f9' }),
  ringColor:   color('Avatar ring', { def: 'rgba(255,255,255,0.12)' }),
};

function StoreBioBlock({ variant, content, style, /* legacy: */ showAvatar, showStats, bioOverride, accentColor, padding, paddingX, paddingY, bgColor }) {
  const { store } = useStoreData();
  const c = gv(content, defaultsFor(CONTENT));

  // Legacy flat props (pre-redesign saved data) still win if present.
  const bio = (bioOverride ?? c.bioOverride) || store?.description || '';
  const av  = showAvatar != null ? showAvatar !== 'false' : c.showAvatar !== false;
  const st  = showStats  != null ? showStats  !== 'false' : c.showStats  !== false;
  const acc = accentColor ?? c.accentColor;

  const s   = style ?? {};
  const pad = s.padding ?? padding ?? { mode: 'hv', h: paddingX ?? 24, v: paddingY ?? 48 };
  const bg  = s.bgColor ?? bgColor ?? 'transparent';
  const common = { store, bio, showAvatar: av, showStats: st, accentColor: acc, padding: pad, bgColor: bg, ringColor: c.ringColor };

  switch (variant) {
    case 'inline':  return <InlineVariant  {...common} />;
    case 'cover':   return <CoverVariant   {...common} />;
    case 'hero':    return <HeroVariant    {...common} />;
    case 'split':   return <SplitVariant   {...common} />;
    case 'profile': return <ProfileVariant {...common} />;
    default:        return <CardVariant    {...common} />;
  }
}

export default {
  label: 'Store Bio',
  render: (props) => <StoreBioBlock {...props} />,
  defaultProps: {
    variant: 'card',
    content: defaultsFor(CONTENT),
    style:   styleDefaults({ padding: padHV(24, 48) }),
  },
  fields: {
    variant: {
      type: 'select',
      label: 'Variant',
      options: [
        { value: 'card',    label: 'Card (centered)' },
        { value: 'inline',  label: 'Inline row' },
        { value: 'cover',   label: 'Cover + banner' },
        { value: 'hero',    label: 'Hero (full-width banner)' },
        { value: 'split',   label: 'Split (editorial)' },
        { value: 'profile', label: 'Profile (Instagram-style)' },
      ],
    },
    content: group('Content', CONTENT),
    style:   group('Style', styleSpecs({ radius: false, maxWidth: false }), { defaultOpen: false }),
  },
};
