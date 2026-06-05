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
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Page header ─────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4 pb-4 border-b gap-4">
          <div>
            <h1 className="text-2xl font-bold">Products</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{totalProducts} results found</p>
          </div>
          <Suspense>
            <SortAndFilterControls currentSort={params.sort || 'newest'} />
          </Suspense>
        </div>

        <Suspense>
          <AppliedFilters categoryTree={categoryTree} />
        </Suspense>

        {/* ── Sidebar + products — sidebar starts below the heading ── */}
        <div className="flex items-start gap-6 mt-4">

          <aside className="hidden lg:block w-52 shrink-0 sticky top-20 self-start max-h-[calc(100vh-5rem)] overflow-y-auto">
            <Suspense>
              <FilterSidebar />
            </Suspense>
          </aside>

          <div className="flex-1 min-w-0">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {products.length > 0 ? (
                products.map(product => (
                  <ProductCard key={product._id} product={product} />
                ))
              ) : (
                <div className="col-span-full text-center py-20">
                  <h2 className="text-xl font-semibold">No products found</h2>
                  <p className="text-muted-foreground mt-2 text-sm">Try adjusting your filters.</p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="mt-10">
                <Suspense>
                  <ProductPagination currentPage={currentPage} totalPages={totalPages} />
                </Suspense>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
