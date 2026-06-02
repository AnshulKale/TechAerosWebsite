'use client';

import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { Button } from '../ui/button';

export default function AppliedFilters({ categoryTree }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname(); // Get the current path
  const filters = Array.from(searchParams.entries());

  const activeFilters = filters.filter(([key]) => key !== 'page' && key !== 'sort' && key !== 'query');

  if (activeFilters.length === 0) return null;

  // --- THIS IS THE FIX ---
  // The function now uses the current `pathname` to build the new URL.
  const removeFilter = (keyToRemove) => {
    const params = new URLSearchParams(searchParams);
    params.delete(keyToRemove);
    if (keyToRemove.includes('_min')) params.delete(keyToRemove.replace('_min', '_max'));
    if (keyToRemove.includes('_max')) params.delete(keyToRemove.replace('_max', '_min'));
    router.push(`${pathname}?${params.toString()}`);
  };

  const clearAllFilters = () => {
    const params = new URLSearchParams(searchParams);
    const query = params.get('query');
    // We construct a new minimal query string, preserving only the search query if it exists.
    const newQuery = query ? `?query=${query}` : '';
    router.push(`${pathname}${newQuery}`);
  };

  const getCategoryName = (slug) => {
    if (!categoryTree || categoryTree.length === 0) return slug;
    for (const cat of categoryTree) {
        if (cat.slug === slug) return cat.name;
        if (cat.subcategories) {
            for (const sub of cat.subcategories) {
                if (sub.slug === slug) return sub.name;
            }
        }
    }
    return slug;
  }

  return (
    <div className="flex items-center flex-wrap gap-2 mb-4">
      <span className="text-sm font-semibold">Applied Filters:</span>
      {activeFilters.map(([key, value]) => {
        let label = `${key}: ${value}`;
        if (key === 'category') label = `${getCategoryName(value)}`;
        if (key === 'price_min') label = `Min Price: $${value}`;
        if (key === 'price_max') label = `Max Price: $${value}`;
        if (key === 'rating') label = `${value}+ Stars`;
        if (key.endsWith('_min') && key !== 'price_min') label = `${key.replace('_min', '')} > ${value}`;
        if (key.endsWith('_max') && key !== 'price_max') label = `${key.replace('_max', '')} < ${value}`;

        return (
          <Badge key={key} variant="secondary" className="flex items-center gap-1 pl-2 pr-1 py-1">
            {label}
            <button onClick={() => removeFilter(key)} className="rounded-full hover:bg-muted p-0.5">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        );
      })}
      <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-primary hover:bg-transparent h-auto p-0">Clear All</Button>
    </div>
  );
}
