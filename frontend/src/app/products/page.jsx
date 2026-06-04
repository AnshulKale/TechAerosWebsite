import { Suspense } from 'react';
import ProductCard from '@/components/product/ProductCard';
import FilterSidebar from '@/components/search/FilterSidebar';
import AppliedFilters from '@/components/search/AppliedFilters';
import { SortAndFilterControls, ProductPagination } from '@/components/search/ProductListingControls';

export const metadata = {
  title: 'Products — TechAeros',
  description: 'Browse Roblox game assets, 3D models, scripts, and more.',
};

async function getProducts(searchParams) {
  try {
    const qs = new URLSearchParams(searchParams).toString();
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/products?${qs}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return { products: [], currentPage: 1, totalPages: 1, totalProducts: 0 };
    return res.json();
  } catch {
    return { products: [], currentPage: 1, totalPages: 1, totalProducts: 0 };
  }
}

async function getCategoryTree() {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_BASE_URL}/categories/tree`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function ProductListingPage({ searchParams }) {
  const params = await searchParams;

  const [{ products, currentPage, totalPages, totalProducts }, categoryTree] = await Promise.all([
    getProducts(params),
    getCategoryTree(),
  ]);

  return (
    <div className="bg-background">
      <div className="container mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">

        {/* Filter sidebar — client, manages its own URL state */}
        <div className="hidden lg:block lg:col-span-1 border-r">
          <Suspense>
            <FilterSidebar />
          </Suspense>
        </div>

        <main className="lg:col-span-3">
          <div className="px-4 sm:px-6 lg:px-8 py-8">

            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4 pb-4 border-b">
              <div>
                <h1 className="text-3xl font-bold">Products</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {totalProducts} results found
                </p>
              </div>
              {/* Sort + mobile filter trigger — client */}
              <Suspense>
                <SortAndFilterControls currentSort={params.sort || 'newest'} />
              </Suspense>
            </div>

            {/* Applied filter chips — client, reads URL params */}
            <Suspense>
              <AppliedFilters categoryTree={categoryTree} />
            </Suspense>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 min-h-[60vh] items-start">
              {products.length > 0 ? (
                products.map(product => <ProductCard key={product._id} product={product} />)
              ) : (
                <div className="col-span-full text-center py-20">
                  <h2 className="text-2xl font-semibold">No Products Found</h2>
                  <p className="text-muted-foreground mt-2">Try adjusting your filters.</p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="mt-12">
                <Suspense>
                  <ProductPagination currentPage={currentPage} totalPages={totalPages} />
                </Suspense>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
