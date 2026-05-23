'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import api from '@/lib/api';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from '@/components/ui/button';
import { Skeleton } from "@/components/ui/skeleton";
import RangeSliderFilter from '../filters/RangeSliderFilter';
import StarRatingFilter from '../filters/StarRatingFilter';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ChevronDown } from 'lucide-react';

const SidebarSkeleton = () => (
  <div className="space-y-4 p-6">
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
  </div>
);

export default function FilterSidebar() {
  const [categoryTree, setCategoryTree] = useState([]);
  const [dynamicAttributes, setDynamicAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname(); // Get the current path, e.g., '/store/my-store'
  const activeCategorySlug = searchParams.get('category');

  const activeCategory = categoryTree.flatMap(c => [c, ...c.subcategories]).find(sc => sc.slug === activeCategorySlug);
  const activeParentCategory = categoryTree.find(c => c._id === activeCategory?.parent);

  useEffect(() => {
    api.get('categories/tree').then(res => {
      setCategoryTree(res.data);
      setLoading(false);
    }).catch(err => console.error("Failed to fetch category tree:", err));
  }, []);

  useEffect(() => {
    if (!activeCategorySlug) {
      setDynamicAttributes([]);
      return;
    }
    api.get(`categories/${activeCategorySlug}/filters`).then(res => {
      setDynamicAttributes(res.data);
    }).catch(err => {
      console.error("Failed to fetch attributes:", err);
      setDynamicAttributes([]);
    });
  }, [activeCategorySlug]);

  // --- THIS IS THE FIX ---
  // The function now uses the current `pathname` to build the new URL,
  // ensuring it stays on the store page.
  const updateQueryParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  };

  const updateRangeQuery = (key, min, max) => {
    const params = new URLSearchParams(searchParams);
    params.set(`${key}_min`, min);
    params.set(`${key}_max`, max);
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  }

  if (loading) return <SidebarSkeleton />;

  return (
    <aside className="lg:h-[calc(100vh-8rem)] lg:sticky lg:top-24">
      <div className="p-6 h-full overflow-y-auto space-y-4">
        <h3 className="text-xl font-semibold">Filters</h3>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full justify-between">
              {activeParentCategory ? activeParentCategory.name : (activeCategory ? activeCategory.name : 'Select Category')} <ChevronDown className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
            <Command>
              <CommandInput placeholder="Search category..." />
              <CommandList>
                <CommandEmpty>No category found.</CommandEmpty>
                <CommandGroup>
                  <CommandItem className="cursor-pointer active:bg-accent/60" onSelect={() => { updateQueryParam('category', null) }}>All Products</CommandItem>
                  {categoryTree.map(cat => (
                    <CommandItem key={cat._id} className="cursor-pointer active:bg-accent/60" onSelect={() => { updateQueryParam('category', cat.slug) }}>
                      {cat.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {(activeParentCategory || (activeCategory && activeCategory.subcategories.length > 0)) && (
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                        {activeCategory?.parent ? activeCategory.name : 'Select Subcategory'} <ChevronDown className="h-4 w-4" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                        <CommandInput placeholder="Search subcategory..." />
                        <CommandList>
                            <CommandEmpty>No subcategory found.</CommandEmpty>
                            <CommandGroup>
                                {(activeParentCategory || activeCategory).subcategories.map(sub => (
                                    <CommandItem key={sub._id} className="cursor-pointer active:bg-accent/60" onSelect={() => { updateQueryParam('category', sub.slug) }}>
                                        {sub.name}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        )}

        {dynamicAttributes.length > 0 && (
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">Attributes <ChevronDown className="h-4 w-4" /></Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-4 space-y-4">
                    {dynamicAttributes.map(attr => {
                        if (attr.type === 'Number') {
                            return <RangeSliderFilter key={attr._id} title={attr.displayName} min={0} max={100000} step={100} onApply={(min, max) => updateRangeQuery(attr.name, min, max)} />
                        }
                        if (attr.type === 'Boolean') {
                            return (
                                <div key={attr._id} className="flex items-center space-x-2">
                                    <Checkbox id={attr.name} onCheckedChange={(checked) => updateQueryParam(attr.name, checked ? 'true' : null)} />
                                    <Label htmlFor={attr.name}>{attr.displayName}</Label>
                                </div>
                            )
                        }
                        return null;
                    })}
                </PopoverContent>
            </Popover>
        )}

        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between">Price <ChevronDown className="h-4 w-4" /></Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-4">
                <RangeSliderFilter title="" prefix="$" min={0} max={1000} step={10} initialMin={searchParams.get('price_min')} initialMax={searchParams.get('price_max')} onApply={(min, max) => updateRangeQuery('price', min, max)} />
            </PopoverContent>
        </Popover>

        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between">Ratings <ChevronDown className="h-4 w-4" /></Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-4">
                <StarRatingFilter initialRating={searchParams.get('rating')} onRatingChange={(rating) => updateQueryParam('rating', rating > 0 ? rating : null)} />
            </PopoverContent>
        </Popover>

      </div>
    </aside>
  );
}
