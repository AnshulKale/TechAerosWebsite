import Link from 'next/link';
import {
  ArrowRight, Paintbrush, ShoppingBag, Lock,
  LayoutGrid, Layers, MousePointerClick, Star,
} from 'lucide-react';

/**
 * FeatureShowcase — marketing section under the homepage hero.
 *
 * Three product pillars, each with a TILTED mock-UI "screenshot" built from
 * pure CSS (no images to load or maintain): the store builder editor, the
 * marketplace, and the Lua obfuscator. Server component — zero client JS.
 */

// ─── CSS mock screenshots ──────────────────────────────────────────────────────

function BrowserFrame({ children, tilt = 'right', glow = '#219dfb' }) {
  const rotation = tilt === 'right'
    ? 'perspective(1400px) rotateY(-8deg) rotateX(2deg)'
    : 'perspective(1400px) rotateY(8deg) rotateX(2deg)';
  return (
    <div className="relative" style={{ transform: rotation }}>
      {/* glow */}
      <div className="absolute -inset-4 rounded-3xl opacity-30 blur-3xl pointer-events-none" style={{ background: glow }} />
      <div
        className="relative overflow-hidden rounded-xl border"
        style={{
          background: '#0d1524',
          borderColor: 'rgba(125,180,240,0.18)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04)',
        }}
      >
        {/* browser chrome */}
        <div className="flex items-center gap-1.5 border-b px-3 py-2" style={{ borderColor: 'rgba(125,180,240,0.12)', background: '#101a2c' }}>
          <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
          <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
          <span className="h-2 w-2 rounded-full bg-[#28c840]" />
          <span className="ml-3 h-3.5 flex-1 max-w-[180px] rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
        </div>
        {children}
      </div>
    </div>
  );
}

const bar = (w, opacity = 0.14, h = 6) => (
  <span className="block rounded-full" style={{ width: w, height: h, background: `rgba(255,255,255,${opacity})` }} />
);

/** Mock: the store builder editor (rail / canvas / properties) */
function BuilderMock() {
  return (
    <BrowserFrame tilt="right" glow="#219dfb">
      <div className="flex" style={{ height: 250 }}>
        {/* blocks panel */}
        <div className="hidden w-[88px] shrink-0 flex-col gap-1.5 border-r p-2 sm:flex" style={{ borderColor: 'rgba(125,180,240,0.12)' }}>
          <span className="mb-1 block h-4 rounded" style={{ background: 'rgba(255,255,255,0.07)' }} />
          {[LayoutGrid, Layers, Star, MousePointerClick].map((Icon, i) => (
            <span key={i} className="flex items-center gap-1.5 rounded px-1.5 py-1" style={{ background: i === 0 ? 'rgba(33,157,251,0.18)' : 'transparent' }}>
              <Icon className="h-2.5 w-2.5" style={{ color: i === 0 ? '#5db1fa' : 'rgba(255,255,255,0.35)' }} />
              {bar('70%', 0.12, 4)}
            </span>
          ))}
        </div>
        {/* canvas */}
        <div className="flex-1 p-3">
          <div className="flex h-full flex-col gap-2 rounded-lg border border-dashed p-3" style={{ borderColor: 'rgba(33,157,251,0.35)' }}>
            <div className="flex h-[45%] flex-col items-center justify-center gap-1.5 rounded-md" style={{ background: 'linear-gradient(120deg, #143058, #0d3e75)' }}>
              {bar('45%', 0.85, 8)}
              {bar('60%', 0.3, 5)}
              <span className="mt-1 block h-5 w-16 rounded-md" style={{ background: '#219dfb' }} />
            </div>
            <div className="grid flex-1 grid-cols-3 gap-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex flex-col gap-1 rounded-md p-1.5" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <span className="block flex-1 rounded" style={{ background: 'rgba(33,157,251,0.22)' }} />
                  {bar('80%', 0.18, 4)}
                  {bar('40%', 0.3, 4)}
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* properties panel */}
        <div className="hidden w-[96px] shrink-0 flex-col gap-2 border-l p-2 md:flex" style={{ borderColor: 'rgba(125,180,240,0.12)' }}>
          {bar('55%', 0.25, 5)}
          {[0, 1, 2].map(i => (
            <span key={i} className="flex items-center justify-between gap-1">
              {bar('38%', 0.12, 4)}
              <span className="block h-3.5 w-9 rounded" style={{ background: 'rgba(255,255,255,0.08)' }} />
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="block h-3.5 w-3.5 rounded" style={{ background: 'linear-gradient(135deg,#219dfb,#8b5cf6)' }} />
            {bar('50%', 0.12, 4)}
          </span>
          {bar('100%', 0.07, 14)}
          {bar('100%', 0.07, 14)}
        </div>
      </div>
    </BrowserFrame>
  );
}

/** Mock: marketplace product grid */
function MarketMock() {
  return (
    <BrowserFrame tilt="left" glow="#8b5cf6">
      <div className="p-3" style={{ height: 250 }}>
        <div className="mb-2 flex items-center gap-2">
          {bar('90px', 0.3, 7)}
          <span className="ml-auto block h-5 w-14 rounded-full" style={{ background: 'rgba(33,157,251,0.25)' }} />
        </div>
        <div className="grid h-[calc(100%-28px)] grid-cols-2 gap-2 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <div key={i} className="flex flex-col gap-1.5 rounded-lg border p-1.5" style={{ borderColor: 'rgba(125,180,240,0.12)', background: 'rgba(255,255,255,0.03)' }}>
              <span className="block flex-1 rounded-md" style={{ background: `linear-gradient(135deg, rgba(33,157,251,${0.32 - i * 0.03}), rgba(139,92,246,${0.22 - i * 0.02}))` }} />
              {bar('75%', 0.2, 4)}
              <span className="flex items-center justify-between">
                <span className="flex gap-0.5">
                  {[...Array(5)].map((_, s) => <Star key={s} className="h-1.5 w-1.5" style={{ color: '#f5b14b', fill: s < 4 ? '#f5b14b' : 'transparent' }} />)}
                </span>
                {bar('22px', 0.4, 5)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </BrowserFrame>
  );
}

/** Mock: obfuscator code window */
function ObfuscatorMock() {
  const lines = [
    ['28%', '#7dd3fc'], ['52%', 'rgba(255,255,255,0.25)'], ['40%', '#a78bfa'],
    ['64%', 'rgba(255,255,255,0.18)'], ['35%', '#34c98e'], ['58%', 'rgba(255,255,255,0.22)'],
    ['22%', '#f5b14b'], ['46%', 'rgba(255,255,255,0.16)'],
  ];
  return (
    <BrowserFrame tilt="right" glow="#34c98e">
      <div className="flex" style={{ height: 250 }}>
        <div className="flex-1 border-r p-3" style={{ borderColor: 'rgba(125,180,240,0.12)' }}>
          <p className="mb-2 font-mono text-[9px]" style={{ color: 'rgba(255,255,255,0.4)' }}>main.lua</p>
          <div className="flex flex-col gap-[7px]">
            {lines.map(([w, c], i) => (
              <span key={i} className="flex items-center gap-2">
                <span className="font-mono text-[8px]" style={{ color: 'rgba(255,255,255,0.2)' }}>{i + 1}</span>
                <span className="block h-[5px] rounded-full" style={{ width: w, background: c }} />
              </span>
            ))}
          </div>
        </div>
        <div className="flex-1 p-3">
          <p className="mb-2 flex items-center gap-1.5 font-mono text-[9px]" style={{ color: '#34c98e' }}>
            <Lock className="h-2.5 w-2.5" /> main_obfuscated.lua
          </p>
          <div className="rounded-md p-2 font-mono text-[8px] leading-[1.8] break-all" style={{ background: 'rgba(52,201,142,0.07)', color: 'rgba(52,201,142,0.65)' }}>
            local _0x4f2a=string.char;local _0xb31c=table.concat;local _0x9e77={0x6c,0x6f,0x61,0x64}…
            <span className="block" style={{ color: 'rgba(255,255,255,0.18)' }}>-- 2,431 lines protected</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="block h-5 w-20 rounded-md" style={{ background: '#34c98e' }} />
            {bar('30%', 0.15, 5)}
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

// ─── Feature rows ──────────────────────────────────────────────────────────────

const FEATURES = [
  {
    id: 'builder',
    badge: 'NEW',
    Icon: Paintbrush,
    accent: '#219dfb',
    title: 'Design your storefront — no code, total control',
    text: 'The visual store builder turns your shop into a brand. Drag in 31 blocks — heroes, product grids, video, reviews, countdown deals — then fine-tune every color, gradient, background and spacing like a design tool. Publish when it\'s perfect.',
    points: ['31 drag-and-drop blocks', 'Figma-style granular styling', 'Free to start — Pro & Elite unlock more'],
    cta: { label: 'Open the builder', href: '/dashboard' },
    cta2: { label: 'See plans', href: '/pricing' },
    Mock: BuilderMock,
  },
  {
    id: 'marketplace',
    Icon: ShoppingBag,
    accent: '#8b5cf6',
    title: 'A marketplace built for Roblox creators',
    text: 'Scripts, 3D models, audio, VFX and animations — every asset reviewed by the community, protected by PayPal, and delivered instantly. Sell your own work with licensing built in.',
    points: ['Instant downloads with licenses', 'Verified reviews & ratings', 'PayPal buyer protection'],
    cta: { label: 'Browse assets', href: '/products' },
    Mock: MarketMock,
  },
  {
    id: 'obfuscator',
    Icon: Lock,
    accent: '#34c98e',
    title: 'Ship your scripts. Keep your source.',
    text: 'The Lua obfuscator hardens your scripts against theft and resale in seconds — upload, protect, download. Your buyers get working code; pirates get spaghetti.',
    points: ['Two protection tiers', 'Re-download from history anytime', 'Pay per use — no subscription'],
    cta: { label: 'Try the obfuscator', href: '/obfuscator' },
    Mock: ObfuscatorMock,
  },
];

export default function FeatureShowcase() {
  return (
    <section className="relative overflow-hidden" style={{ background: '#0F0E1A' }}>
      {/* faint bottom glow bridging into the page background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(ellipse 70% 50% at 50% 115%, rgba(33,157,251,0.14) 0%, transparent 70%)' }}
      />

      <div className="relative container mx-auto px-4 py-20 md:py-24">
        {/* Section header */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#219dfb]">Everything in one place</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            More than a marketplace
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Buy and sell premium assets, build a storefront that converts, and
            protect the code you ship — all under one roof.
          </p>
        </div>

        {/* Feature rows */}
        <div className="flex flex-col gap-20 md:gap-28">
          {FEATURES.map(({ id, badge, Icon, accent, title, text, points, cta, cta2, Mock }, i) => (
            <div
              key={id}
              className={`grid items-center gap-10 md:grid-cols-2 md:gap-14 ${i % 2 === 1 ? 'md:[&>*:first-child]:order-2' : ''}`}
            >
              {/* Copy */}
              <div>
                <div className="mb-4 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: `${accent}1f`, color: accent }}>
                    <Icon className="h-4 w-4" />
                  </span>
                  {badge && (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white" style={{ background: accent }}>
                      {badge}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-extrabold leading-snug tracking-tight text-white sm:text-[1.7rem]">
                  {title}
                </h3>
                <p className="mt-4 text-[15px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)' }}>
                  {text}
                </p>
                <ul className="mt-5 flex flex-col gap-2">
                  {points.map(p => (
                    <li key={p} className="flex items-center gap-2.5 text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: accent }} />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Link
                    href={cta.href}
                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
                    style={{ background: accent, boxShadow: `0 10px 30px ${accent}45` }}
                  >
                    {cta.label} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {cta2 && (
                    <Link href={cta2.href} className="text-sm font-semibold transition-colors hover:text-white" style={{ color: 'rgba(255,255,255,0.55)' }}>
                      {cta2.label} →
                    </Link>
                  )}
                </div>
              </div>

              {/* Tilted mock screenshot */}
              <div className="min-w-0">
                <Mock />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
