'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, area, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { Mail, MessageCircle, Twitter, Globe } from 'lucide-react';

const TYPES = {
  email:   { label: 'Email',   Icon: Mail },
  discord: { label: 'Discord', Icon: MessageCircle },
  x:       { label: 'X',       Icon: Twitter },
  website: { label: 'Website', Icon: Globe },
};

const CONTENT = {
  title:       txt('Title', { def: 'Get in touch', maxLength: 60 }),
  note:        area('Note', { def: '', maxLength: 200 }),
  accentColor: color('Accent color', { def: '#2899f9' }),
};

function methodHref(m) {
  if (m.type === 'email') return /\S+@\S+\.\S+/.test(m.value) ? `mailto:${m.value}` : null;
  if (m.type === 'discord') return /^https:\/\/(discord\.gg|discord\.com)\//.test(m.value) ? m.value : null;
  return /^https:\/\//.test(m.value) ? m.value : null;
}

function MethodRow({ m, accent }) {
  const meta = TYPES[m.type] ?? TYPES.website;
  const href = methodHref(m);
  const inner = (
    <>
      <span style={{
        width: 34, height: 34, borderRadius: 9, flexShrink: 0,
        background: `${accent}1c`, color: accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <meta.Icon size={15} />
      </span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700 }}>{m.label || meta.label}</span>
        <span style={{ display: 'block', fontSize: 11.5, color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {m.value}
        </span>
      </span>
    </>
  );
  const baseStyle = {
    display: 'flex', alignItems: 'center', gap: 12, minHeight: 44,
    textDecoration: 'none', color: 'hsl(var(--foreground))', padding: '6px 8px', borderRadius: 10,
  };
  return href
    ? <a href={href} target={m.type === 'email' ? undefined : '_blank'} rel="noopener noreferrer" style={baseStyle}>{inner}</a>
    : <div style={baseStyle}>{inner}</div>;
}

function ContactCardBlock({ variant, methods, content, style }) {
  const c = gv(content, defaultsFor(CONTENT));
  const valid = (methods ?? []).filter(m => m?.value);

  const header = (
    <>
      {c.title && <h2 style={{ margin: 0, fontSize: 'clamp(1.15rem,2.2vw,1.5rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>{c.title}</h2>}
      {c.note && <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.65, color: 'hsl(var(--muted-foreground))', whiteSpace: 'pre-line' }}>{c.note}</p>}
    </>
  );

  if (variant === 'strip') {
    return (
      <SectionWrapper style={style}>
        <div
          className="flex flex-col sm:flex-row sm:items-center"
          style={{
            gap: 18, padding: '22px 26px', borderRadius: 16,
            background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
          }}
        >
          <div style={{ flex: 1 }}>{header}</div>
          <div className="flex flex-col sm:flex-row" style={{ gap: 6 }}>
            {valid.map((m, i) => <MethodRow key={i} m={m} accent={c.accentColor} />)}
          </div>
        </div>
      </SectionWrapper>
    );
  }

  return (
    <SectionWrapper style={style}>
      <div style={{
        maxWidth: 440, margin: '0 auto', textAlign: 'center',
        background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
        borderRadius: 18, padding: '32px 26px',
      }}>
        {header}
        {valid.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 18, textAlign: 'left' }}>
            {valid.map((m, i) => <MethodRow key={i} m={m} accent={c.accentColor} />)}
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Contact Card',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'card',  label: 'Centered card' },
        { value: 'strip', label: 'Horizontal strip' },
      ],
    },
    methods: {
      type: 'array',
      label: 'Contact methods',
      max: 5,
      getItemSummary: (item, i) => item.label || TYPES[item.type]?.label || `Method ${i + 1}`,
      defaultItemProps: { type: 'email', value: '', label: '' },
      arrayFields: {
        type: {
          type: 'select', label: 'Type',
          options: Object.entries(TYPES).map(([value, { label }]) => ({ value, label })),
        },
        value: { type: 'text', label: 'Address / URL' },
        label: { type: 'text', label: 'Label (optional)' },
      },
    },
    content: group('Content', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'card',
    methods: [
      { type: 'email',   value: 'hello@yourstudio.com',        label: 'Email us' },
      { type: 'discord', value: 'https://discord.gg/your-server', label: 'Join our Discord' },
    ],
    content: defaultsFor(CONTENT),
    style: styleDefaults({ padding: padHV(24, 48) }),
  },
  render: (props) => <ContactCardBlock {...props} />,
};
