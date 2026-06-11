'use client';
/**
 * /pricing — store-builder tier comparison + upgrade entry point.
 *
 * NOTE: actual tier checkout isn't wired to the backend yet (there is no
 * /stores/:id/upgrade endpoint or PayPal plan flow). The buttons currently
 * surface a "coming soon" toast — swap `handleUpgrade` for the real checkout
 * once the payment flow exists.
 */
import { toast } from 'sonner';
import Link from 'next/link';
import { Check, Crown, Sparkles, Rocket } from 'lucide-react';

const TIERS = [
  {
    id: 'free',
    name: 'Free',
    Icon: Sparkles,
    price: '$0',
    period: 'forever',
    tagline: 'Everything you need to open your store.',
    accent: '#64769a',
    features: [
      'Custom store page with the visual builder',
      '11 core blocks — hero, products, images, socials & more',
      'Full color, gradient & layout control',
      'Sell unlimited assets',
    ],
    cta: 'Current plan',
  },
  {
    id: 'pro',
    name: 'Pro',
    Icon: Rocket,
    price: '$9.99',
    period: '/ month',
    tagline: 'For serious sellers who want a storefront that converts.',
    accent: '#2899f9',
    highlight: true,
    features: [
      'Everything in Free',
      '+11 Pro blocks — carousels, galleries, video, FAQ, reviews…',
      'Multi-column layouts & featured product spotlights',
      'Audio previews for sound assets',
      'Stats bar with live store numbers',
    ],
    cta: 'Upgrade to Pro',
  },
  {
    id: 'elite',
    name: 'Elite',
    Icon: Crown,
    price: '$24.99',
    period: '/ month',
    tagline: 'The full toolkit for studios and top creators.',
    accent: '#f5b14b',
    features: [
      'Everything in Pro',
      '+9 Elite blocks — countdown deals, tabs, 3D model viewer…',
      'Newsletter capture & Discord community blocks',
      'Team showcase, roadmap timeline & badge wall',
      'Priority support',
    ],
    cta: 'Upgrade to Elite',
  },
];

function TierCard({ tier }) {
  const { Icon } = tier;

  const handleUpgrade = () => {
    if (tier.id === 'free') return;
    // TODO: replace with the real tier-checkout flow once the backend
    // endpoint + PayPal plan subscription exist.
    toast.info('Plan checkout is coming soon — hang tight!', {
      description: 'Tier upgrades are being wired up. Your layout is safe meanwhile: locked blocks stay in your draft.',
    });
  };

  return (
    <div
      className="relative flex flex-col rounded-2xl border bg-card p-7"
      style={{
        borderColor: tier.highlight ? tier.accent : 'hsl(var(--border))',
        boxShadow: tier.highlight ? `0 0 0 1px ${tier.accent}, 0 24px 80px ${tier.accent}26` : undefined,
      }}
    >
      {tier.highlight && (
        <span
          className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
          style={{ background: tier.accent }}
        >
          Most popular
        </span>
      )}

      <div className="flex items-center gap-2.5">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl"
          style={{ background: `${tier.accent}1f`, color: tier.accent }}
        >
          <Icon size={17} />
        </span>
        <h2 className="text-lg font-extrabold">{tier.name}</h2>
      </div>

      <div className="mt-5 flex items-baseline gap-1.5">
        <span className="text-4xl font-extrabold tracking-tight">{tier.price}</span>
        <span className="text-sm text-muted-foreground">{tier.period}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tier.tagline}</p>

      <ul className="mt-6 flex flex-1 flex-col gap-2.5">
        {tier.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-[13px] leading-snug">
            <Check size={14} className="mt-0.5 shrink-0" style={{ color: tier.accent }} />
            <span className="text-foreground/85">{f}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={handleUpgrade}
        disabled={tier.id === 'free'}
        className="mt-7 w-full rounded-xl px-4 py-3 text-sm font-bold transition-transform hover:-translate-y-0.5 disabled:cursor-default disabled:opacity-50 disabled:hover:translate-y-0"
        style={
          tier.id === 'free'
            ? { background: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))' }
            : { background: tier.accent, color: '#fff', boxShadow: `0 10px 32px ${tier.accent}55` }
        }
      >
        {tier.cta}
      </button>
    </div>
  );
}

export default function PricingClient() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-16">
      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Store builder plans</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Build a storefront that sells for you
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
          Every plan includes the full visual builder. Higher tiers unlock more
          blocks and more ways to convert visitors into buyers — upgrade or
          downgrade anytime, your layout is never deleted.
        </p>
      </div>

      {/* Tier cards */}
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {TIERS.map((tier) => <TierCard key={tier.id} tier={tier} />)}
      </div>

      {/* FAQ-ish footnote */}
      <div className="mx-auto mt-12 max-w-2xl text-center text-[13px] leading-relaxed text-muted-foreground">
        <p>
          Downgrading never deletes your work — blocks above your plan simply
          pause until you upgrade again or remove them. Questions?{' '}
          <Link href="/store" className="font-semibold text-primary hover:underline">
            Visit your store dashboard
          </Link>{' '}
          or reach out to support.
        </p>
      </div>
    </main>
  );
}
