'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import api from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import RangeSliderFilter from '../filters/RangeSliderFilter';
import { cn } from '@/lib/utils';

function SidebarSkeleton() {
  return (
    <div className="space-y-1 p-2">
      {[...Array(5)].map((_, i) => (
        <Skeleton key={i} className="h-9 w-full rounded" />
      ))}
    </div>
  );
}

// A single clickable filter row inside a section
function FilterRow({ label, active, onClick, indent = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full text-left text-sm py-1.5 rounded transition-colors flex items-center gap-2',
        indent ? 'pl-5 pr-2' : 'px-2',
        active
          ? 'text-primary font-medium bg-primary/[0.06]'
          : 'text-foreground/75 hover:text-foreground hover:bg-muted/60'
      )}
    >
      <span
        className={cn(
          'inline-block w-1.5 h-1.5 rounded-full shrink-0 transition-colors',
          active ? 'bg-primary' : 'bg-transparent'
        )}
      />
      {label}
    </button>
  );
}

export default function FilterSidebar() {
  const [categoryTree, setCategoryTree]     = useState([]);
  const [dynamicAttributes, setDynamicAttributes] = useState([]);
  const [loading, setLoading]               = useState(true);

  const router      = useRouter();
  const searchParams = useSearchParams();
  const pathname    = usePathname();

  const activeCategorySlug = searchParams.get('category');
  const isFreeOnly         = searchParams.get('price_max') === '0';

  const allFlat        = categoryTree.flatMap(c => [c, ...(c.subcategories || [])]);
  const activeCategory = allFlat.find(c => c.slug === activeCategorySlug);
  const activeParent   = activeCategory?.parent
    ? categoryTree.find(c => c._id === activeCategory.parent)
    : null;

  const subcategoryList = activeParent
    ? activeParent.subcategories
    : activeCategory?.subcategories?.length > 0
      ? activeCategory.subcategories
      : null;

  // Which accordion items start open
  const defaultOpen = ['category'];
  if (subcategoryList)           defaultOpen.push('subcategory');
  if (dynamicAttributes.length)  defaultOpen.push('attributes');
  if (!isFreeOnly)               defaultOpen.push('price');

  // ── Data fetching ──────────────────────────────────────────────────────────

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

  // ── URL helpers ────────────────────────────────────────────────────────────

  const setParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value != null) params.set(key, value); else params.delete(key);
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const setRange = (key, min, max) => {
    const params = new URLSearchParams(searchParams);
    params.set(`${key}_min`, min);
    params.set(`${key}_max`, max);
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const toggleFreeOnly = (checked) => {
    const params = new URLSearchParams(searchParams);
    if (checked) { params.set('price_min', '0'); params.set('price_max', '0'); }
    else         { params.delete('price_min'); params.delete('price_max'); }
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="rounded-lg border border-border bg-card">
        <SidebarSkeleton />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card text-sm">

      <Accordion type="multiple" defaultValue={defaultOpen}>

        {/* ── Category ──────────────────────────────────────────── */}
        <AccordionItem value="category" className="border-b border-border px-1">
          <AccordionTrigger className="px-3 py-2.5 text-sm font-medium hover:no-underline hover:bg-muted/40 rounded">
            Category
          </AccordionTrigger>
          <AccordionContent className="pb-2 pt-0">
            <div className="space-y-0.5">
              <FilterRow
                label="All products"
                active={!activeCategorySlug}
                onClick={() => setParam('category', null)}
              />
              {categoryTree.map(cat => (
                <FilterRow
                  key={cat._id}
                  label={cat.name}
                  active={activeCategorySlug === cat.slug}
                  onClick={() => setParam('category', cat.slug)}
                />
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* ── Subcategory (only when applicable) ────────────────── */}
        {subcategoryList && (
          <AccordionItem value="subcategory" className="border-b border-border px-1">
            <AccordionTrigger className="px-3 py-2.5 text-sm font-medium hover:no-underline hover:bg-muted/40 rounded">
              {activeParent?.name ?? activeCategory?.name}
            </AccordionTrigger>
            <AccordionContent className="pb-2 pt-0">
              <div className="space-y-0.5">
                {subcategoryList.map(sub => (
                  <FilterRow
                    key={sub._id}
                    label={sub.name}
                    indent
                    active={activeCategorySlug === sub.slug}
                    onClick={() => setParam('category', sub.slug)}
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ── Dynamic attributes (when a category defines them) ─── */}
        {dynamicAttributes.length > 0 && (
          <AccordionItem value="attributes" className="border-b border-border px-1">
            <AccordionTrigger className="px-3 py-2.5 text-sm font-medium hover:no-underline hover:bg-muted/40 rounded">
              Attributes
            </AccordionTrigger>
            <AccordionContent className="pb-3 px-2">
              <div className="space-y-3">
                {dynamicAttributes.map(attr => {
                  if (attr.type === 'Number') {
                    return (
                      <RangeSliderFilter
                        key={attr._id}
                        title={attr.displayName}
                        min={0} max={100000} step={100}
                        onApply={(min, max) => setRange(attr.name, min, max)}
                      />
                    );
                  }
                  if (attr.type === 'Boolean') {
                    return (
                      <div key={attr._id} className="flex items-center gap-2">
                        <Checkbox
                          id={attr.name}
                          onCheckedChange={checked => setParam(attr.name, checked ? 'true' : null)}
                        />
                        <Label htmlFor={attr.name} className="text-sm cursor-pointer">
                          {attr.displayName}
                        </Label>
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ── Price range (hidden when Free only is active) ─────── */}
        {!isFreeOnly && (
          <AccordionItem value="price" className="border-b-0 px-1">
            <AccordionTrigger className="px-3 py-2.5 text-sm font-medium hover:no-underline hover:bg-muted/40 rounded">
              Price range
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-3">
              <RangeSliderFilter
                title=""
                prefix="$"
                min={0} max={1000} step={10}
                initialMin={searchParams.get('price_min')}
                initialMax={searchParams.get('price_max')}
                onApply={(min, max) => setRange('price', min, max)}
              />
            </AccordionContent>
          </AccordionItem>
        )}

      </Accordion>

      {/* ── Free only — quiet, at the very bottom ─────────────────── */}
      <div className="border-t border-border px-4 py-2.5">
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

    </div>
  );
}
