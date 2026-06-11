'use client';
/**
 * /pricing — store-builder tier comparison + PayPal checkout.
 *
 * Tiers are sold as TIME PASSES (one-time PayPal payments, same flow as the
 * obfuscator credit packages): monthly at full price, or a year up-front at
 * the discounted equivalent monthly rate. The backend (/api/tiers) validates
 * amounts and stamps tierExpiresAt on the store.
 */
import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import { Check, Crown, Sparkles, Rocket, X } from 'lucide-react';

const PAYPAL_OPTIONS = {
  'client-id': process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID,
  currency: 'USD',
  intent: 'capture',
};

// Display pricing — must match backend TIER_PLANS in tierController.js
const PRICES = {
  pro:   { monthly: '7.99',  yearlyPerMonth: '4.99', yearlyTotal: '59.88' },
  elite: { monthly: '14.99', yearlyPerMonth: '9.99', yearlyTotal: '119.88' },
};

const TIERS = [
  {
    id: 'free',
    name: 'Free',
    Icon: Sparkles,
    tagline: 'Everything you need to open your store.',
    accent: '#64769a',
    features: [
      'Custom store page with the visual builder',
      '11 core blocks — hero, products, images, socials & more',
      'Full color, gradient & layout control',
      'Sell unlimited assets',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    Icon: Rocket,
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
  },
  {
    id: 'elite',
    name: 'Elite',
    Icon: Crown,
    tagline: 'The full toolkit for studios and top creators.',
    accent: '#f5b14b',
    features: [
      'Everything in Pro',
      '+9 Elite blocks — countdown deals, tabs, 3D model viewer…',
      'Newsletter capture & Discord community blocks',
      'Team showcase, roadmap timeline & badge wall',
      'Priority support',
    ],
  },
];

// ─── Checkout modal ────────────────────────────────────────────────────────────
function CheckoutModal({ tier, period, store, onClose, onSuccess }) {
  const price = period === 'yearly' ? PRICES[tier.id].yearlyTotal : PRICES[tier.id].monthly;

  const createOrder = async () => {
    const { data } = await api.post('/tiers/purchase/create', {
      storeId: store._id,
      tier: tier.id,
      period,
    });
    return data.paypalOrderId;
  };

  const onApprove = async (data) => {
    try {
      const res = await api.post('/tiers/purchase/capture', {
        paypalOrderId: data.orderID,
        storeId: store._id,
        tier: tier.id,
        period,
      });
      toast.success(`${tier.name} activated for "${store.name}"!`, {
        description: `Valid until ${new Date(res.data.tierExpiresAt).toLocaleDateString()}.`,
      });
      window.dispatchEvent(new Event('notificationsUpdated'));
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment could not be completed.');
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-6" onClick={e => e.stopPropagation()}>
        <div className="mb-1 flex items-start justify-between">
          <h2 className="text-base font-extrabold">
            {tier.name} — {period === 'yearly' ? '1 year' : '1 month'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X size={16} /></button>
        </div>
        <p className="text-xs text-muted-foreground">
          For <span className="font-semibold text-foreground">{store.name}</span> · one-time payment of{' '}
          <span className="font-semibold text-foreground">${price}</span>
          {period === 'yearly' && <> (≈ ${PRICES[tier.id].yearlyPerMonth}/mo)</>}
          . No auto-renewal — extend anytime.
        </p>
        <div className="mt-5">
          <PayPalButtons
            style={{ layout: 'vertical', shape: 'rect', label: 'pay' }}
            createOrder={createOrder}
            onApprove={onApprove}
            onError={() => toast.error('PayPal checkout failed. Please try again.')}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Tier card ─────────────────────────────────────────────────────────────────
function TierCard({ tier, period, currentTier, onBuy }) {
  const { Icon } = tier;
  const isFree = tier.id === 'free';
  const isCurrent = currentTier === tier.id;
  const price = isFree ? '0' : period === 'yearly' ? PRICES[tier.id].yearlyPerMonth : PRICES[tier.id].monthly;

  return (
    <div
      className="relative flex flex-col rounded-2xl border bg-card p-7"
      style={{
        borderColor: tier.highlight ? tier.accent : 'hsl(var(--border))',
        boxShadow: tier.highlight ? `0 0 0 1px ${tier.accent}, 0 24px 80px ${tier.accent}26` : undefined,
      }}
    >
      {tier.highlight && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white" style={{ background: tier.accent }}>
          Most popular
        </span>
      )}

      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: `${tier.accent}1f`, color: tier.accent }}>
          <Icon size={17} />
        </span>
        <h2 className="text-lg font-extrabold">{tier.name}</h2>
        {isCurrent && (
          <span className="ml-auto rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Current
          </span>
        )}
      </div>

      <div className="mt-5 flex items-baseline gap-1.5">
        <span className="text-4xl font-extrabold tracking-tight">${price}</span>
        <span className="text-sm text-muted-foreground">{isFree ? 'forever' : '/ month'}</span>
      </div>
      {!isFree && period === 'yearly' && (
        <p className="mt-1 text-xs text-muted-foreground">
          billed <span className="font-semibold text-foreground">${PRICES[tier.id].yearlyTotal}</span> once a year
          <span className="ml-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
            save {Math.round((1 - PRICES[tier.id].yearlyPerMonth / PRICES[tier.id].monthly) * 100)}%
          </span>
        </p>
      )}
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
        onClick={() => !isFree && onBuy(tier)}
        disabled={isFree}
        className="mt-7 w-full rounded-xl px-4 py-3 text-sm font-bold transition-transform hover:-translate-y-0.5 disabled:cursor-default disabled:opacity-50 disabled:hover:translate-y-0"
        style={
          isFree
            ? { background: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))' }
            : { background: tier.accent, color: '#fff', boxShadow: `0 10px 32px ${tier.accent}55` }
        }
      >
        {isFree ? 'Included for everyone' : isCurrent ? `Extend ${tier.name}` : `Get ${tier.name}`}
      </button>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function PricingClient() {
  const { isAuthenticated } = useAuth();
  const [period, setPeriod] = useState('monthly');
  const [stores, setStores] = useState([]);
  const [storeIdx, setStoreIdx] = useState(0);
  const [checkout, setCheckout] = useState(null); // tier being bought | null
  const fetched = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || fetched.current) return;
    fetched.current = true;
    api.get('/stores/mystores')
      .then(({ data }) => setStores(Array.isArray(data) ? data : []))
      .catch(() => { /* not fatal — page still shows pricing */ });
  }, [isAuthenticated]);

  const store = stores[storeIdx] ?? null;
  const currentTier = store?.tier ?? null;

  const handleBuy = (tier) => {
    if (!isAuthenticated) {
      toast.info('Log in to upgrade your store.', { description: 'You need an account and a store first.' });
      return;
    }
    if (!store) {
      toast.info('Create your store first.', { description: 'Plans attach to a store — set one up from your dashboard.' });
      return;
    }
    setCheckout(tier);
  };

  const refreshStores = () => {
    api.get('/stores/mystores').then(({ data }) => setStores(Array.isArray(data) ? data : [])).catch(() => {});
  };

  return (
    <PayPalScriptProvider options={PAYPAL_OPTIONS}>
      <main className="mx-auto w-full max-w-6xl px-5 py-16">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Store builder plans</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Build a storefront that sells for you
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            Every plan includes the full visual builder. Higher tiers unlock more
            blocks and more ways to convert visitors into buyers.
          </p>

          {/* Billing toggle */}
          <div className="mt-7 inline-flex items-center rounded-full border border-border bg-card p-1">
            {['monthly', 'yearly'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                  period === p ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p === 'monthly' ? 'Monthly' : (
                  <span className="flex items-center gap-1.5">
                    Yearly
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${period === 'yearly' ? 'bg-white/20' : 'bg-emerald-500/15 text-emerald-400'}`}>
                      -37%
                    </span>
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Store selector (only when the user owns several stores) */}
          {stores.length > 1 && (
            <div className="mt-4 text-xs text-muted-foreground">
              Upgrading:{' '}
              <select
                value={storeIdx}
                onChange={e => setStoreIdx(parseInt(e.target.value, 10))}
                className="rounded-md border border-border bg-card px-2 py-1 text-xs font-semibold text-foreground"
              >
                {stores.map((s, i) => <option key={s._id} value={i}>{s.name}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* Tier cards */}
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TIERS.map((tier) => (
            <TierCard key={tier.id} tier={tier} period={period} currentTier={currentTier} onBuy={handleBuy} />
          ))}
        </div>

        <div className="mx-auto mt-12 max-w-2xl text-center text-[13px] leading-relaxed text-muted-foreground">
          <p>
            Plans are one-time passes — no surprise auto-renewals. Buying the same
            plan again stacks time on top of your current expiry. Downgrading never
            deletes your work: blocks above your plan simply pause until you
            upgrade again or remove them.{' '}
            <Link href="/dashboard" className="font-semibold text-primary hover:underline">
              Go to your dashboard
            </Link>
          </p>
        </div>

        {checkout && store && (
          <CheckoutModal
            tier={checkout}
            period={period}
            store={store}
            onClose={() => setCheckout(null)}
            onSuccess={() => { setCheckout(null); refreshStores(); }}
          />
        )}
      </main>
    </PayPalScriptProvider>
  );
}
