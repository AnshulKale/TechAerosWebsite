'use client';

import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function StoreSortSelect() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  // Get current sort values from URL
  const currentSortBy = searchParams.get('sortBy') || 'createdAt';
  const currentOrder = searchParams.get('order') || 'desc';
  
  // Create a combined sort value for the select
  const getCurrentSortValue = () => {
    if (currentSortBy === 'price' && currentOrder === 'desc') return 'price_desc';
    if (currentSortBy === 'price' && currentOrder === 'asc') return 'price_asc';
    if (currentSortBy === 'createdAt' && currentOrder === 'desc') return 'newest';
    return 'newest'; // default fallback
  };

  const handleSortChange = (value) => {
    const params = new URLSearchParams(searchParams);
    
    // Set sortBy and order based on the selected value
    switch (value) {
      case 'price_desc':
        params.set('sortBy', 'price');
        params.set('order', 'desc');
        break;
      case 'price_asc':
        params.set('sortBy', 'price');
        params.set('order', 'asc');
        break;
      case 'newest':
      default:
        params.set('sortBy', 'createdAt');
        params.set('order', 'desc');
        break;
    }

    // Reset to first page when sorting changes
    params.delete('page');
    
    // Update the URL
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <Select value={getCurrentSortValue()} onValueChange={handleSortChange}>
      <SelectTrigger className="w-full md:w-[180px]">
        <SelectValue placeholder="Sort by" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="newest">Newest</SelectItem>
        <SelectItem value="price_desc">Price: High to Low</SelectItem>
        <SelectItem value="price_asc">Price: Low to High</SelectItem>
      </SelectContent>
    </Select>
  );
}