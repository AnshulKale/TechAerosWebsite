'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import ProductCard from '@/components/product/ProductCard';
import FilterSidebar from '@/components/search/FilterSidebar';
import AppliedFilters from '@/components/search/AppliedFilters';
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from '@/components/ui/button';
import { Filter } from 'lucide-react';

const ProductSkeleton = () => (
  <div className="flex flex-col space-y-3">
    <div className="aspect-video w-full bg-muted rounded-lg animate-pulse"></div>
    <div className="w-3/4 h-5 bg-muted rounded animate-pulse"></div>
    <div className="w-1/4 h-5 bg-muted rounded animate-pulse"></div>
  </div>
);

function ProductPageContent() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalProducts: 0 });
  const [loading, setLoading] = useState(true);
  const [categoryTree, setCategoryTree] = useState([]);
  
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    api.get('/categories/tree').then(res => setCategoryTree(res.data));
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/products?${searchParams.toString()}`);
        setProducts(response.data.products);
        setPagination({
          currentPage: response.data.currentPage,
          totalPages: response.data.totalPages,
          totalProducts: response.data.totalProducts,
        });
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [searchParams]);

  const handlePageChange = (newPage) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', newPage.toString());
    router.push(`/products?${params.toString()}`);
  };
  
  const handleSortChange = (newSort) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', newSort);
    params.set('page', '1');
    router.push(`/products?${params.toString()}`);
  };

  return (
    <div className="bg-background">
      <div className="container mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="hidden lg:block lg:col-span-1 border-r">
          <FilterSidebar />
        </div>

        <main className="lg:col-span-3">
          <div className="px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4 pb-4 border-b">
              <div>
                <h1 className="text-3xl font-bold">Products</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {pagination.totalProducts} results found
                </p>
              </div>
              <div className="flex items-center gap-4 mt-4 sm:mt-0">
                <Sheet>
                  <SheetTrigger asChild className="lg:hidden">
                    <Button variant="outline" size="icon" aria-label="Open filters"><Filter className="h-4 w-4" /></Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 p-0">
                    <FilterSidebar />
                  </SheetContent>
                </Sheet>
                <Select value={searchParams.get('sort') || 'newest'} onValueChange={handleSortChange}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="price-asc">Price: Low to High</SelectItem>
                    <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <AppliedFilters categoryTree={categoryTree} />

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 min-h-[60vh] items-start">
              {loading ? (
                Array.from({ length: 9 }).map((_, i) => <ProductSkeleton key={i} />)
              ) : products.length > 0 ? (
                products.map(product => <ProductCard key={product._id} product={product} />)
              ) : (
                <div className="col-span-full text-center py-20">
                    <h2 className="text-2xl font-semibold">No Products Found</h2>
                    <p className="text-muted-foreground mt-2">Try adjusting your filters.</p>
                </div>
              )}
            </div>

            {pagination.totalPages > 1 && !loading && (
              <div className="mt-12">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (pagination.currentPage > 1) handlePageChange(pagination.currentPage - 1); }} />
                    </PaginationItem>
                    <PaginationItem>
                      <span className="px-4 text-sm">Page {pagination.currentPage} of {pagination.totalPages}</span>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (pagination.currentPage < pagination.totalPages) handlePageChange(pagination.currentPage + 1); }} />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ProductListingPage() {
  return (
    <Suspense fallback={<div className="container text-center py-20">Loading Page...</div>}>
      <ProductPageContent />
    </Suspense>
  );
}