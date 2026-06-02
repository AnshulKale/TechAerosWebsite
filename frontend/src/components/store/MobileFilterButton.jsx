'use client';

import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import FilterSidebar from '@/components/search/FilterSidebar';

export default function MobileFilterButton({ storeSlug }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center gap-2 md:hidden">
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-4 overflow-y-auto">
        <SheetTitle className="sr-only">Product Filters</SheetTitle>
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 pt-2">Filters</p>
        <FilterSidebar storeSlug={storeSlug} />
      </SheetContent>
    </Sheet>
  );
}
