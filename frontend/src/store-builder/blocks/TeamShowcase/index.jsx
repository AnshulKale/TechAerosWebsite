'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, sel, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';

const SETTINGS = {
  title: txt('Title', { def: 'Meet the Team', maxLength: 60 }),
  columns: sel('Columns', [
    { value: '3', label: '3' }, { value: '4', label: '4' },
  ], { def: '4' }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

function MemberAvatar({ m, size }) {
  if (m.avatarUrl) {
    return <img src={m.avatarUrl} alt={m.name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }} />;
  }
  return (
    <span style={{
      width: size, height: size, borderRadius: '50%',
      background: 'hsl(var(--muted))', color: 'hsl(var(--foreground))',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.32, fontWeight: 700,
    }}>
      {(m.name ?? '?').slice(0, 2).toUpperCase()}
    </span>
  );
}

function MemberCard({ m, accent, size = 72 }) {
  const card = (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
      background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
      borderRadius: 14, padding: '22px 14px', textAlign: 'center', height: '100%',
    }}>
      <MemberAvatar m={m} size={size} />
      <div>
        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>{m.name}</p>
        {m.role && <p style={{ margin: '3px 0 0', fontSize: 11.5, color: accent, fontWeight: 600 }}>{m.role}</p>}
      </div>
    </div>
  );
  return m.socialUrl && /^https:\/\//.test(m.socialUrl)
    ? <a href={m.socialUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>{card}</a>
    : card;
}

function TeamShowcaseBlock({ variant, members, settings, style }) {
  const s = gv(settings, defaultsFor(SETTINGS));
  const valid = (members ?? []).filter(m => m?.name);
  if (valid.length === 0) return null;

  const cols = parseInt(s.columns, 10) || 4;
  const title = s.title && (
    <h2 style={{ margin: '0 0 26px', textAlign: 'center', fontSize: 'clamp(1.2rem,2.4vw,1.6rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>
      {s.title}
    </h2>
  );

  if (variant === 'row') {
    return (
      <SectionWrapper style={style}>
        {title}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'center' }}>
          {valid.map((m, i) => (
            <div key={i} title={`${m.name}${m.role ? ` — ${m.role}` : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
              <MemberAvatar m={m} size={56} />
              <span style={{ fontSize: 11, fontWeight: 600 }}>{m.name}</span>
            </div>
          ))}
        </div>
      </SectionWrapper>
    );
  }

  if (variant === 'spotlight') {
    const [lead, ...rest] = valid;
    return (
      <SectionWrapper style={style}>
        {title}
        <div className="flex flex-col lg:flex-row" style={{ gap: 20 }}>
          <div style={{ flex: '0 0 auto', minWidth: 0, maxWidth: 360, margin: '0 auto', width: '100%' }}>
            <MemberCard m={lead} accent={s.accentColor} size={104} />
          </div>
          {rest.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3" style={{ gap: 14, flex: 1 }}>
              {rest.map((m, i) => <MemberCard key={i} m={m} accent={s.accentColor} size={56} />)}
            </div>
          )}
        </div>
      </SectionWrapper>
    );
  }

  // grid
  return (
    <SectionWrapper style={style}>
      {title}
      <div className={`grid grid-cols-2 ${cols === 3 ? 'md:grid-cols-3' : 'md:grid-cols-3 xl:grid-cols-4'}`} style={{ gap: 14 }}>
        {valid.map((m, i) => <MemberCard key={i} m={m} accent={s.accentColor} />)}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Team Showcase',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'grid',      label: 'Card grid' },
        { value: 'row',       label: 'Avatar row' },
        { value: 'spotlight', label: 'Lead spotlight' },
      ],
    },
    members: {
      type: 'array',
      label: 'Members',
      max: 12,
      getItemSummary: (item, i) => item.name || `Member ${i + 1}`,
      defaultItemProps: { name: '', role: '', avatarUrl: '', socialUrl: '' },
      arrayFields: {
        name:      { type: 'text', label: 'Name' },
        role:      { type: 'text', label: 'Role' },
        avatarUrl: { type: 'text', label: 'Avatar URL' },
        socialUrl: { type: 'text', label: 'Profile link (https://…)' },
      },
    },
    settings: group('Settings', SETTINGS),
    style:    group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'grid',
    members: [
      { name: 'Alex',  role: 'Founder & 3D Artist', avatarUrl: '', socialUrl: '' },
      { name: 'Sam',   role: 'VFX Designer',        avatarUrl: '', socialUrl: '' },
      { name: 'Riley', role: 'Sound Designer',      avatarUrl: '', socialUrl: '' },
    ],
    settings: defaultsFor(SETTINGS),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <TeamShowcaseBlock {...props} />,
};
