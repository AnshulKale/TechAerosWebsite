'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { ChevronDown, Star, Search, X } from 'lucide-react';
import api from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// ── Lightweight collapsible section ─────────────────────────────────────────
function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border last:border-0">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex items-center justify-between w-full px-3 py-2.5 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
      >
        {title}
        <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform duration-150', open && 'rotate-180')} />
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}

// ── Single clickable filter row ──────────────────────────────────────────────
function FilterRow({ label, active, onClick, indent = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full text-left text-[0.8125rem] py-1.5 rounded flex items-center gap-2 transition-colors',
        indent ? 'pl-4 pr-1' : 'px-1',
        active ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      <span className={cn('w-1 h-1 rounded-full shrink-0 transition-colors', active ? 'bg-primary' : 'bg-border')} />
      {label}
    </button>
  );
}

function SidebarSkeleton() {
  return (
    <div className="space-y-2 p-3">
      {[...Array(6)].map((_, i) => (
        <Skeleton key={i} className="h-5 w-full rounded" />
      ))}
    </div>
  );
}

export default function FilterSidebar() {
  const [categoryTree, setCategoryTree] = useState([]);
  const [dynamicAttributes, setDynamicAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [storeInput, setStoreInput] = useState('');

  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const activeCategorySlug = searchParams.get('category');
  const activeRating = searchParams.get('rating');
  const activeStore = searchParams.get('store');
  const isFreeOnly = searchParams.get('price_max') === '0';


  // Keep price + store inputs in sync with URL
  useEffect(() => {
    if (!isFreeOnly) {
      setPriceMin(searchParams.get('price_min') || '');
      setPriceMax(searchParams.get('price_max') || '');
    }
    setStoreInput(searchParams.get('store') || '');
  }, [searchParams, isFreeOnly]);

  useEffect(() => {
    api.get('categories/tree')
      .then(res => { setCategoryTree(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeCategorySlug) { setDynamicAttributes([]); return; }
    api.get(`categories/${activeCategorySlug}/filters`)
      .then(res => setDynamicAttributes(res.data))
      .catch(() => setDynamicAttributes([]));
  }, [activeCategorySlug]);

  const setParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value != null) params.set(key, value); else params.delete(key);
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const applyPrice = () => {
    const params = new URLSearchParams(searchParams);
    if (priceMin !== '') params.set('price_min', priceMin); else params.delete('price_min');
    if (priceMax !== '') params.set('price_max', priceMax); else params.delete('price_max');
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const applyStore = () => {
    const params = new URLSearchParams(searchParams);
    const val = storeInput.trim();
    if (val) params.set('store', val); else params.delete('store');
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const clearStore = () => {
    setStoreInput('');
    const params = new URLSearchParams(searchParams);
    params.delete('store');
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const toggleFreeOnly = (checked) => {
    const params = new URLSearchParams(searchParams);
    if (checked) {
      params.set('price_min', '0');
      params.set('price_max', '0');
      setPriceMin('0');
      setPriceMax('0');
    } else {
      params.delete('price_min');
      params.delete('price_max');
      setPriceMin('');
      setPriceMax('');
    }
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-border bg-card">
        <SidebarSkeleton />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">

      {/* ── Category tree ────────────────────────────────────────── */}
      <Section title="Category">
        <div className="space-y-0.5">
          <FilterRow label="All" active={!activeCategorySlug} onClick={() => setParam('category', null)} />
          {categoryTree.map(cat => {
            const hasChildren = cat.subcategories?.length > 0;
            // Expand when this cat or one of its children is the active slug
            const isExpanded = activeCategorySlug === cat.slug ||
              cat.subcategories?.some(s => s.slug === activeCategorySlug);

            return (
              <div key={cat._id}>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setParam('category', cat.slug)}
                    className={cn(
                      'flex-1 text-left text-[0.8125rem] py-1.5 pl-1 rounded-l flex items-center gap-2 transition-colors',
                      activeCategorySlug === cat.slug ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className={cn('w-1 h-1 rounded-full shrink-0', activeCategorySlug === cat.slug ? 'bg-primary' : 'bg-border')} />
                    {cat.name}
                  </button>
                  {hasChildren && (
                    <button
                      type="button"
                      onClick={() => setParam('category', isExpanded && activeCategorySlug === cat.slug ? null : cat.slug)}
                      className="px-1 py-1.5 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ChevronDown className={cn('h-3 w-3 transition-transform duration-150', isExpanded && 'rotate-180')} />
                    </button>
                  )}
                </div>

                {hasChildren && isExpanded && (
                  <div className="ml-3 pl-2 border-l border-border space-y-0.5 mt-0.5 mb-1">
                    {cat.subcategories.map(sub => (
                      <FilterRow
                        key={sub._id}
                        label={sub.name}
                        active={activeCategorySlug === sub.slug}
                        onClick={() => setParam('category', sub.slug)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      {/* ── Dynamic attributes (category-specific) ───────────────── */}
      {dynamicAttributes.length > 0 && (
        <Section title="Attributes">
          <div className="space-y-2">
            {dynamicAttributes.map(attr => {
              if (attr.type === 'Boolean') {
                return (
                  <label key={attr._id} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      id={attr.name}
                      className="h-3.5 w-3.5"
                      onCheckedChange={checked => setParam(attr.name, checked ? 'true' : null)}
                    />
                    <span className="text-xs text-muted-foreground">{attr.displayName}</span>
                  </label>
                );
              }
              return null;
            })}
          </div>
        </Section>
      )}

      {/* ── Price ────────────────────────────────────────────────── */}
      <Section title="Price">
        <div className="space-y-2.5">
          <div className="flex items-center gap-1">
            <div className="relative flex-1">
              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[0.65rem] text-muted-foreground pointer-events-none">$</span>
              <Input
                type="number"
                min={0}
                placeholder="Min"
                value={priceMin}
                onChange={e => setPriceMin(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && applyPrice()}
                disabled={isFreeOnly}
                className="pl-5 h-7 text-xs"
              />
            </div>
            <span className="text-muted-foreground text-xs shrink-0">—</span>
            <div className="relative flex-1">
              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[0.65rem] text-muted-foreground pointer-events-none">$</span>
              <Input
                type="number"
                min={0}
                placeholder="Max"
                value={priceMax}
                onChange={e => setPriceMax(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && applyPrice()}
                disabled={isFreeOnly}
                className="pl-5 h-7 text-xs"
              />
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 px-2 text-xs shrink-0"
              onClick={applyPrice}
              disabled={isFreeOnly}
            >
              Go
            </Button>
          </div>
          <label className="flex items-center gap-2 cursor-pointer w-fit">
            <Checkbox
              id="free-only"
              checked={isFreeOnly}
              onCheckedChange={toggleFreeOnly}
              className="h-3.5 w-3.5"
            />
            <span className="text-xs text-muted-foreground">Free only</span>
          </label>
        </div>
      </Section>

      {/* ── Store ───────────────────────────────────────────────── */}
      <Section title="Store">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Store slug…"
            value={storeInput}
            onChange={e => setStoreInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && applyStore()}
            className="w-full pl-6 pr-6 h-7 text-xs rounded-md border border-input bg-background ring-offset-background placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
          {storeInput && (
            <button
              type="button"
              onClick={clearStore}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        {activeStore && (
          <p className="text-[0.65rem] text-muted-foreground mt-1.5 px-0.5">
            Filtering: <span className="font-medium text-foreground">{activeStore}</span>
          </p>
        )}
      </Section>

      {/* ── Rating ───────────────────────────────────────────────── */}
      <Section title="Rating" defaultOpen={false}>
        <div className="space-y-0.5">
          {[4, 3, 2, 1].map(stars => (
            <button
              key={stars}
              type="button"
              onClick={() => setParam('rating', activeRating === String(stars) ? null : String(stars))}
              className={cn(
                'flex items-center gap-1.5 w-full px-1 py-1.5 rounded text-xs transition-colors',
                activeRating === String(stars)
                  ? 'text-primary font-medium'
                  : 'text-foreground/60 hover:text-foreground'
              )}
            >
              <span className={cn('w-1 h-1 rounded-full shrink-0', activeRating === String(stars) ? 'bg-primary' : 'bg-border')} />
              <div className="flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={cn('w-2.5 h-2.5', i < stars ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/20')} />
                ))}
              </div>
              <span className="text-muted-foreground text-[0.65rem]">& up</span>
            </button>
          ))}
        </div>
      </Section>

    </div>
  );
}
