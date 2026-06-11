'use client';
import SectionWrapper from '../../shared/SectionWrapper';
import { group, txt, tog, color, defaultsFor } from '../../fields/Group';
import { styleSpecs, styleDefaults, padHV, gv } from '../../fields/presets';
import { MessageCircle } from 'lucide-react';

const DISCORD_RE = /^https:\/\/(discord\.gg|discord\.com\/invite)\/[\w-]+$/;

const CONTENT = {
  serverName:    txt('Server name', { def: 'My Studio Discord', maxLength: 50 }),
  inviteUrl:     txt('Invite URL', { def: '', placeholder: 'https://discord.gg/…' }),
  description:   txt('Description', { def: '', maxLength: 120 }),
  memberText:    txt('Member text', { def: '', maxLength: 30, placeholder: 'e.g. 2,400 members' }),
  showOnlineDot: tog('Online dot', { def: true }),
  accentColor:   color('Accent color', { def: '#5865F2' }),
};

function JoinButton({ url, accent }) {
  return (
    <a
      href={url} target="_blank" rel="noopener noreferrer"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0,
        background: accent, color: '#fff', textDecoration: 'none',
        fontSize: 13, fontWeight: 700, padding: '10px 22px', borderRadius: 9,
      }}
    >
      <MessageCircle size={14} /> Join server
    </a>
  );
}

function DiscordInviteBlock({ variant, content, style, puck }) {
  const c = gv(content, defaultsFor(CONTENT));
  const isEditor = puck?.isEditing;
  const valid = DISCORD_RE.test(c.inviteUrl ?? '');

  if (!valid) {
    return isEditor ? (
      <SectionWrapper style={style}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '36px 16px', border: '2px dashed hsl(var(--border))', borderRadius: 12, color: 'hsl(var(--muted-foreground))', fontSize: 12.5 }}>
          <MessageCircle size={16} />
          {c.inviteUrl ? 'Invite must be a discord.gg or discord.com/invite link.' : 'Paste your Discord invite URL in the panel →'}
        </div>
      </SectionWrapper>
    ) : null;
  }

  const dot = c.showOnlineDot && (
    <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#3ba55d', display: 'inline-block', flexShrink: 0, boxShadow: '0 0 0 3px rgba(59,165,93,0.2)' }} />
  );

  if (variant === 'banner') {
    return (
      <SectionWrapper style={style}>
        <div
          className="flex flex-col sm:flex-row items-center justify-between text-center sm:text-left"
          style={{
            gap: 16, padding: '18px 24px', borderRadius: 14,
            background: `linear-gradient(100deg, ${c.accentColor}26, transparent 70%)`,
            border: `1px solid ${c.accentColor}40`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, background: c.accentColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <MessageCircle size={19} />
            </span>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>{c.serverName} {dot}</p>
              {(c.description || c.memberText) && (
                <p style={{ margin: '3px 0 0', fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>
                  {[c.description, c.memberText].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>
          <JoinButton url={c.inviteUrl} accent={c.accentColor} />
        </div>
      </SectionWrapper>
    );
  }

  // card — Discord-style server card
  return (
    <SectionWrapper style={style}>
      <div style={{
        maxWidth: 480, margin: '0 auto', borderRadius: 16, overflow: 'hidden',
        background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))',
      }}>
        <div style={{ height: 64, background: `linear-gradient(110deg, ${c.accentColor}, ${c.accentColor}88)` }} />
        <div style={{ padding: '0 20px 20px' }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, marginTop: -28,
            background: c.accentColor, border: '4px solid hsl(var(--card))',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
          }}>
            <MessageCircle size={24} />
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>{c.serverName} {dot}</p>
          {c.description && <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.6, color: 'hsl(var(--muted-foreground))' }}>{c.description}</p>}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, gap: 12 }}>
            {c.memberText
              ? <span style={{ fontSize: 11.5, color: 'hsl(var(--muted-foreground))' }}>{c.memberText}</span>
              : <span />}
            <JoinButton url={c.inviteUrl} accent={c.accentColor} />
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

export default {
  label: 'Discord Invite',
  fields: {
    variant: {
      type: 'select', label: 'Variant',
      options: [
        { value: 'card',   label: 'Server card' },
        { value: 'banner', label: 'Slim banner' },
      ],
    },
    content: group('Content', CONTENT),
    style:   group('Style', styleSpecs({ radius: false }), { defaultOpen: false }),
  },
  defaultProps: {
    variant: 'card',
    content: defaultsFor(CONTENT),
    style:   styleDefaults({ padding: padHV(24, 40) }),
  },
  render: (props) => <DiscordInviteBlock {...props} />,
};
