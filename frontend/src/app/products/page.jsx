'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// A simple loading skeleton component for a better user experience
const ProductSkeleton = () => (
  <div className="flex flex-col space-y-2">
    <div className="aspect-video w-full bg-gray-200 rounded-lg animate-pulse"></div>
    <div className="w-3/4 h-4 bg-gray-200 rounded animate-pulse"></div>
    <div className="w-1/4 h-4 bg-gray-200 rounded animate-pulse"></div>
  </div>
);

export default function ProductListingPage() {
  const [products, setProducts] = useState([]);
  const [activeFilters, setActiveFilters] = useState([]);
  const [page, setPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // This will be dynamic later, based on the URL
  const activeCategorySlug = '3d-models';

  // Fetch initial data when the component loads
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const filterPromise = api.get(`/categories/${activeCategorySlug}/filters`);
        const productPromise = api.get(`/products?category=${activeCategorySlug}&page=1&limit=25`);
        
        const [filterResponse, productResponse] = await Promise.all([filterPromise, productPromise]);

        setActiveFilters(filterResponse.data);
        setProducts(productResponse.data.products);
        setTotalProducts(productResponse.data.totalProducts);
        setHasNextPage(productResponse.data.hasNextPage);
        setPage(1);

      } catch (error) {
        console.error("Failed to fetch initial data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [activeCategorySlug]);

  // Function to load more products when the button is clicked
  const handleLoadMore = async () => {
    if (!hasNextPage || loadingMore) return;
    
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const response = await api.get(`/products?category=${activeCategorySlug}&page=${nextPage}&limit=25`);
      setProducts(prevProducts => [...prevProducts, ...response.data.products]);
      setHasNextPage(response.data.hasNextPage);
      setPage(nextPage);
    } catch (error) {
      console.error("Failed to load more products:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* --- FIXED LEFT SIDEBAR --- */}
      <aside className="hidden lg:block w-80 bg-gray-50 border-r border-gray-200 fixed left-0 top-0 h-full overflow-y-auto">
        <div className="p-6 pt-24"> {/* pt-24 to account for navbar height */}
          <h3 className="text-lg font-semibold mb-6 text-gray-900">Filters</h3>
          <div className="space-y-6">
            {activeFilters.length > 0 ? (
              activeFilters.map((filter) => {
                switch (filter.type) {
                  case 'Checkbox':
                    return (
                      <div key={filter._id} className="flex items-center space-x-2">
                        <Checkbox id={filter.name} />
                        <Label htmlFor={filter.name} className="text-sm text-gray-700">
                          {filter.displayName}
                        </Label>
                      </div>
                    );
                  case 'Slider':
                    return (
                      <div key={filter._id} className="space-y-3">
                        <Label className="font-semibold text-sm text-gray-900">
                          {filter.displayName}
                        </Label>
                        <Slider defaultValue={[0, 500]} max={1000} step={10} className="w-full" />
                      </div>
                    );
                  default:
                    return null;
                }
              })
            ) : (
              <p className="text-sm text-gray-500">No filters available.</p>
            )}
          </div>
        </div>
      </aside>

      {/* --- MAIN CONTENT AREA WITH LEFT MARGIN --- */}
      <main className="flex-1 lg:ml-80"> {/* ml-80 to account for fixed sidebar width */}
        <div className="px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 pb-4 border-b border-gray-200">
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            <div className="flex items-center gap-4 mt-2 sm:mt-0">
              <p className="text-sm text-gray-600">
                Showing {products.length} of {totalProducts} results
              </p>
              <Select>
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

          {/* Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
            {loading ? (
              // Show skeletons only during the initial page load
              Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)
            ) : (
              // Otherwise, show the actual products
              products.map(product => (
                <ProductCard key={product._id} product={product} />
              ))
            )}
          </div>

          {/* Load More Button */}
          {hasNextPage && (
            <div className="text-center mt-8 pt-6 border-t border-gray-200">
              <Button 
                onClick={handleLoadMore} 
                disabled={loadingMore}
                className="px-8 py-2"
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}