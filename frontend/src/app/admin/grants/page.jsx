'use client';
/**
 * /admin/grants — give any user store tiers or obfuscator credits.
 *
 * Flow: search a user by username/email → see their stores + credit balance
 * → grant a tier (with duration or permanent) or adjust credits.
 */
import { useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Search, Gift, Crown, Loader2, Coins, CalendarClock } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input }  from '@/components/ui/input';
import { Badge }  from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const TIER_BADGE = {
  free:  'bg-gray-500/10 text-gray-400 border-gray-500/20',
  pro:   'bg-blue-500/10 text-blue-400 border-blue-500/20',
  elite: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

const DURATIONS = [
  { value: 1,  label: '1 month' },
  { value: 3,  label: '3 months' },
  { value: 12, label: '1 year' },
  { value: 0,  label: 'Permanent' },
];

function StoreTierCard({ store, onGranted }) {
  const [tier, setTier] = useState(store.tier === 'free' ? 'pro' : store.tier);
  const [months, setMonths] = useState(1);
  const [saving, setSaving] = useState(false);

  const grant = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch('/admin/grants/store-tier', { storeId: store._id, tier, months });
      toast.success(`"${store.name}" is now ${data.tier}${data.tierExpiresAt ? ` until ${new Date(data.tierExpiresAt).toLocaleDateString()}` : ' (permanent)'}.`);
      onGranted();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Grant failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card/50 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{store.name}</span>
        <Badge variant="outline" className={TIER_BADGE[store.effectiveTier] ?? TIER_BADGE.free}>
          {store.effectiveTier}
        </Badge>
        {store.tierExpiresAt && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarClock className="h-3 w-3" />
            until {new Date(store.tierExpiresAt).toLocaleDateString()}
          </span>
        )}
        {!store.tierExpiresAt && store.tier !== 'free' && (
          <span className="text-xs text-muted-foreground">permanent</span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={tier}
          onChange={e => setTier(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
        >
          <option value="free">Free (revoke)</option>
          <option value="pro">Pro</option>
          <option value="elite">Elite</option>
        </select>
        <select
          value={months}
          onChange={e => setMonths(parseInt(e.target.value, 10))}
          disabled={tier === 'free'}
          className="h-9 rounded-md border border-border bg-background px-2 text-sm disabled:opacity-40"
        >
          {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
        <Button size="sm" onClick={grant} disabled={saving}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crown className="h-3.5 w-3.5" />}
          <span className="ml-1.5">Apply</span>
        </Button>
      </div>
    </div>
  );
}

function CreditsCard({ user, credits, onGranted }) {
  const [tier1, setTier1] = useState(0);
  const [tier2, setTier2] = useState(0);
  const [saving, setSaving] = useState(false);

  const grant = async () => {
    setSaving(true);
    try {
      const { data } = await api.post('/admin/grants/obfuscator-credits', { userId: user._id, tier1, tier2 });
      toast.success(`Credits updated — Tier 1: ${data.tier1}, Tier 2: ${data.tier2}.`);
      setTier1(0); setTier2(0);
      onGranted();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Grant failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card/50 p-4">
      <div className="flex items-center gap-2 text-sm">
        <Coins className="h-4 w-4 text-amber-400" />
        <span className="font-semibold">Obfuscator credits</span>
        <span className="text-xs text-muted-foreground">
          current: Tier 1 × {credits.tier1} · Tier 2 × {credits.tier2}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted-foreground">
          Tier 1 +/-
          <Input type="number" value={tier1} onChange={e => setTier1(parseInt(e.target.value, 10) || 0)} className="mt-1 h-9 w-24" />
        </label>
        <label className="text-xs text-muted-foreground">
          Tier 2 +/-
          <Input type="number" value={tier2} onChange={e => setTier2(parseInt(e.target.value, 10) || 0)} className="mt-1 h-9 w-24" />
        </label>
        <Button size="sm" onClick={grant} disabled={saving || (tier1 === 0 && tier2 === 0)}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Gift className="h-3.5 w-3.5" />}
          <span className="ml-1.5">Apply</span>
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Use negative numbers to revoke. Balances never go below zero.</p>
    </div>
  );
}

export default function AdminGrantsPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const search = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.get('/admin/grants/lookup', { params: { q: query.trim() } });
      setResult(data);
    } catch (err) {
      setResult(null);
      toast.error(err.response?.data?.message || 'Lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const refresh = () => search();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Gift className="h-5 w-5" /> Grants</CardTitle>
          <CardDescription>
            Give any user a store tier or obfuscator credits — exact username or email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={search} className="flex gap-2">
            <Input
              placeholder="username or email…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="max-w-sm"
            />
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span className="ml-1.5">Look up</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{result.user.username}</CardTitle>
            <CardDescription>
              {result.user.email} · member since {new Date(result.user.createdAt).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Store tiers */}
            {result.stores.length === 0 ? (
              <p className="text-sm text-muted-foreground">This user has no stores yet — tiers attach to a store.</p>
            ) : (
              result.stores.map(store => (
                <StoreTierCard key={store._id} store={store} onGranted={refresh} />
              ))
            )}

            {/* Obfuscator credits */}
            <CreditsCard user={result.user} credits={result.obfuscatorCredits} onGranted={refresh} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
