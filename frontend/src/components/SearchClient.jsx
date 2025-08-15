'use client';

import React from 'react';
import algoliasearch from 'algoliasearch/lite';
import { 
  InstantSearch, 
  Hits, 
  Configure, 
  SearchBox, 
  SortBy, 
  Stats,
  Pagination,
  useInstantSearch // <-- 1. IMPORT THE MISSING HOOK
} from 'react-instantsearch-hooks-web';

// --- Import Your Existing Components ---
import FilterSidebar from './FilterSidebar';
import ProductCard from './ProductCard';
import AppliedFilters from './AppliedFilters';
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from '@/components/ui/button';
import { Filter } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination as ShadcnPagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

const searchClient = algoliasearch(
  process.env.NEXT_PUBLIC_ALGOLIA_APP_ID,
  process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_ONLY_KEY
);

function Hit({ hit }) {
  return <ProductCard product={hit} />;
}

// This is a custom component to show a "No Results" message
function NoResultsBoundary({ children, fallback }) {
  const { results } = useInstantSearch(); // <-- This line will now work
  if (!results.__isArtificial && results.nbHits === 0) {
    return fallback;
  }
  return children;
}

const NoResults = () => (
  <div className="col-span-full text-center py-20">
    <h2 className="text-2xl font-semibold">No Products Found</h2>
    <p className="text-muted-foreground mt-2">Try adjusting your filters or search query.</p>
  </div>
);


export default function SearchClient() {
  return (
    <InstantSearch searchClient={searchClient} indexName="products">
      {/* Configure default search parameters */}
      <Configure hitsPerPage={9} />

      <div className="bg-background">
        <div className="container mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Your Filter Sidebar (we will make this work in the next step) */}
          <div className="hidden lg:block lg:col-span-1 border-r">
            <FilterSidebar />
          </div>

          <main className="lg:col-span-3">
            <div className="px-4 sm:px-6 lg:px-8 py-8">
              {/* This section perfectly mimics your original page's header */}
              <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4 pb-4 border-b">
                <div>
                  <h1 className="text-3xl font-bold">Products</h1>
                  {/* Stats widget shows "X results found" */}
                  <Stats className="text-sm text-muted-foreground mt-1"
                    translations={{
                      root: ({ nbHits }) => `${nbHits} results found`,
                    }}
                  />
                </div>
                <div className="flex items-center gap-4 mt-4 sm:mt-0">
                  {/* Mobile Filter Sheet */}
                  <Sheet>
                    <SheetTrigger asChild className="lg:hidden">
                      <Button variant="outline" size="icon"><Filter className="h-4 w-4" /></Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-80 p-0">
                      <FilterSidebar />
                    </SheetContent>
                  </Sheet>
                  {/* SortBy widget for sorting options */}
                  <SortBy
                    className="w-[180px]"
                    items={[
                      { value: 'products', label: 'Newest' },
                      { value: 'products_price_asc', label: 'Price: Low to High' },
                      { value: 'products_price_desc', label: 'Price: High to Low' },
                    ]}
                  />
                </div>
              </div>
              
              <AppliedFilters />

              {/* Your original product grid layout */}
              <NoResultsBoundary fallback={<NoResults />}>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 min-h-[60vh]">
                  <Hits hitComponent={Hit} />
                </div>
              </NoResultsBoundary>

              {/* Algolia-powered Pagination */}
              <div className="mt-12">
                <Pagination padding={2} showFirst={false} showLast={false} />
              </div>

            </div>
          </main>
        </div>
      </div>
    </InstantSearch>
  );
}
