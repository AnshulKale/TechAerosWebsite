'use client';
/**
 * /admin/gifts — gift any published product to any user, free of charge.
 *
 * Flow: search a user by exact username/email (same pattern as /admin/grants)
 * → search a product by name (live dropdown with thumbnails) → send gift.
 *
 * The backend creates a real completed $0 order tagged payment_provider
 * 'admin-gift', so the product appears in the recipient's My Purchases with a
 * "TechAeros Gift" badge and is downloadable like any normal purchase.
 */
import { useState, useEffect, useRef } from 'react';
import api from '@/lib/api';
import Image from 'next/image';
import { toast } from 'sonner';
import { assetUrl } from '@/lib/assetUrl';
import { Search, Gift, Loader2, Package, X, CheckCircle2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input }  from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// ─── Product search with card-style dropdown ──────────────────────────────────
function ProductSearch({ ownedProductIds, selected, onSelect }) {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen]       = useState(false);
  const [searching, setSearching] = useState(false);
  const boxRef = useRef(null);

  // Debounced live search — waits 300ms after the last keystroke.
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); setOpen(false); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get('/admin/gifts/product-search', { params: { q: query.trim() } });
        setResults(data);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // Close the dropdown when clicking anywhere outside it.
  useEffect(() => {
    const close = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  // A product is already chosen — show it as a card with a clear (×) button.
  if (selected) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card/50 p-3">
        <div className="relative h-12 w-12 flex-shrink-0 rounded-md overflow-hidden bg-muted">
          {selected.thumbnailUrl ? (
            <Image src={assetUrl(selected.thumbnailUrl)} alt={selected.name} fill className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center"><Package className="h-5 w-5 text-muted-foreground" /></div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium truncate">{selected.name}</p>
          <p className="text-xs text-muted-foreground">
            {selected.storeName} · ${(selected.price / 100).toFixed(2)} · {selected.licenseTier} license
          </p>
        </div>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => onSelect(null)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search products by name…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          className="pl-9"
        />
        {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>

      {/* Dropdown — one card per result, thumbnail on the left */}
      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-border bg-background shadow-lg overflow-hidden">
          {results.length === 0 && !searching && (
            <p className="px-4 py-3 text-sm text-muted-foreground">No published products match "{query}".</p>
          )}
          {results.map(p => {
            const owned = ownedProductIds.includes(p._id);
            return (
              <button
                key={p._id}
                type="button"
                disabled={owned}
                onClick={() => { onSelect(p); setQuery(''); setOpen(false); }}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors border-b border-border last:border-b-0
                  ${owned ? 'opacity-40 cursor-not-allowed' : 'hover:bg-muted/60 cursor-pointer'}`}
              >
                <div className="relative h-10 w-10 flex-shrink-0 rounded-md overflow-hidden bg-muted">
                  {p.thumbnailUrl ? (
                    <Image src={assetUrl(p.thumbnailUrl)} alt={p.name} fill className="object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center"><Package className="h-4 w-4 text-muted-foreground" /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {p.storeName} · ${(p.price / 100).toFixed(2)}
                  </p>
                </div>
                {owned && <span className="text-[11px] text-muted-foreground flex-shrink-0">already owned</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function AdminGiftsPage() {
  // User lookup (same UX as /admin/grants)
  const [query, setQuery]     = useState('');
  const [looking, setLooking] = useState(false);
  const [result, setResult]   = useState(null); // { user, ownedProductIds }

  // Gift state
  const [product, setProduct] = useState(null);
  const [sending, setSending] = useState(false);
  const [lastGift, setLastGift] = useState(null); // { productName, username }

  const search = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setLooking(true);
    setLastGift(null);
    try {
      const { data } = await api.get('/admin/gifts/user-lookup', { params: { q: query.trim() } });
      setResult(data);
      setProduct(null);
    } catch (err) {
      setResult(null);
      toast.error(err.response?.data?.message || 'Lookup failed.');
    } finally {
      setLooking(false);
    }
  };

  const sendGift = async () => {
    if (!result?.user || !product) return;
    setSending(true);
    try {
      const { data } = await api.post('/admin/gifts', { userId: result.user._id, productId: product._id });
      toast.success(data.message);
      setLastGift({ productName: product.name, username: result.user.username });
      // Mark as owned locally so it can't be gifted twice without re-searching.
      setResult(prev => ({ ...prev, ownedProductIds: [...prev.ownedProductIds, product._id] }));
      setProduct(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gift failed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Gift className="h-5 w-5" /> Product Gifts</CardTitle>
          <CardDescription>
            Give any user a product for free — exact username or email. Appears in their
            My Purchases as a TechAeros gift, downloadable like a normal purchase.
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
            <Button type="submit" disabled={looking}>
              {looking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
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
              {' '}· owns {result.ownedProductIds.length} product{result.ownedProductIds.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ProductSearch
              ownedProductIds={result.ownedProductIds}
              selected={product}
              onSelect={setProduct}
            />

            <Button onClick={sendGift} disabled={!product || sending}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
              <span className="ml-1.5">
                {product ? `Gift "${product.name}" to ${result.user.username}` : 'Select a product to gift'}
              </span>
            </Button>

            {lastGift && (
              <p className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" />
                "{lastGift.productName}" gifted to @{lastGift.username} — it's in their My Purchases now.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
