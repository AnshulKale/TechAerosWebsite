'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/lib/api'; // Assuming you have a configured api instance
import { Skeleton } from "@/components/ui/skeleton";
import ProductGrid from '@/components/product/ProductGrid'; // Using your existing ProductGrid

// A skeleton loader that accurately mimics your ProductGrid layout
const GridSkeleton = () => {
  return (
    <section>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex flex-col space-y-3">
            <Skeleton className="h-[225px] w-full rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

// This is the core logic component
function StoreProductGridContent({ storeSlug }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const searchParams = useSearchParams();

  useEffect(() => {
    const fetchStoreProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams(searchParams);
        // Add the store's slug to the API query
       // Inside the useEffect in StoreProductGrid.jsx
        params.set('store', storeSlug);

        console.log('Fetching products with params:', params.toString()); // Debug log

        const response = await api.get(`api/products?${params.toString()}`);
        
        console.log('API Response:', response.data); // Debug log
        
        // Handle both formats: direct array or nested in products property
        const productsData = response.data?.products || response.data || [];
        setProducts(Array.isArray(productsData) ? productsData : []);

      } catch (error) {
        console.error("Failed to fetch store products:", error);
        setError(error.response?.data?.message || 'Failed to load products');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    if (storeSlug) {
      fetchStoreProducts();
    }
  }, [searchParams, storeSlug]);

  if (loading) {
    return <GridSkeleton />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-semibold text-red-600">Error Loading Products</h3>
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  // A safety check to ensure products is an array before rendering
  if (!Array.isArray(products) || products.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-semibold">No Products Found</h3>
        <p className="text-muted-foreground">
          This store doesn't have any products yet, or try adjusting your filters.
        </p>
      </div>
    );
  }

  // Here we use your existing ProductGrid component
  return <ProductGrid title="Store Products" products={products} />;
}

// We wrap the main component in a Suspense boundary
export default function StoreProductGrid({ storeSlug }) {
    return (
        <Suspense fallback={<GridSkeleton />}>
            <StoreProductGridContent storeSlug={storeSlug} />
        </Suspense>
    );
}