'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';

// We will reuse the components from your main products/store pages
import FilterSidebar from '@/components/FilterSidebar';
import ProductGrid from '@/components/ProductGrid';
import AppliedFilters from '@/components/AppliedFilters';
import StoreSortSelect from '@/components/StoreSortSelect'; // Reusing for sorting UI
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

// A Skeleton Loader for the initial page load for a better UX
const CategoryPageSkeleton = () => (
    <div className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Skeleton */}
        <div className="lg:col-span-1">
            <Skeleton className="h-[600px] w-full" />
        </div>
        {/* Main Content Skeleton */}
        <div className="lg:col-span-3 space-y-6">
            <Skeleton className="h-12 w-1/2" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(9)].map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}
            </div>
        </div>
    </div>
);

function CategoryPageContent() {
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    
    const [products, setProducts] = useState([]);
    const [category, setCategory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });

    const { slug } = params;
    // Debounce searchParams to prevent rapid API calls while user is selecting multiple filters
    const [debouncedSearchParams] = useDebounce(searchParams, 300);

    useEffect(() => {
        if (!slug) return;

        const fetchCategoryData = async () => {
            setLoading(true);
            try {
                // Create a mutable URLSearchParams object from the current URL filters
                const queryParams = new URLSearchParams(debouncedSearchParams.toString());
                // Crucially, add the category slug from the URL to the query
                queryParams.set('category', slug);

                // Now, the API call sends all filters PLUS the category filter
                const response = await api.get(`/products?${queryParams.toString()}`);
                const { products: fetchedProducts, currentPage, totalPages, category: fetchedCategory } = response.data;
                
                setProducts(fetchedProducts || []);
                setPagination({ currentPage, totalPages });
                // We get the proper category name from the API now
                setCategory(fetchedCategory);

            } catch (error) {
                console.error("Failed to fetch category products:", error);
                setProducts([]); // Clear products on error
            } finally {
                setLoading(false);
            }
        };

        fetchCategoryData();
    }, [slug, debouncedSearchParams]); // Re-fetch when slug or any filter changes

    // A more robust way to get the category name for the title
    const categoryName = category?.name || slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    const handlePageChange = (newPage) => {
        const params = new URLSearchParams(searchParams);
        params.set('page', newPage.toString());
        router.push(`/category/${slug}?${params.toString()}`);
    };

    return (
        <main className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
                {/* Column 1: Filter Sidebar */}
                <div className="lg:col-span-1 sticky top-24">
                    {/* The FilterSidebar component works out of the box because it reads from the URL */}
                    <FilterSidebar />
                </div>

                {/* Column 2: Main Content */}
                <div className="lg:col-span-3">
                    <h1 className="text-4xl font-bold mb-4">{categoryName}</h1>
                    <div className="flex justify-between items-center mb-6">
                        <AppliedFilters />
                        <StoreSortSelect />
                    </div>

                    {loading ? (
                         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[...Array(9)].map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}
                         </div>
                    ) : (
                        <ProductGrid products={products} />
                    )}

                    {/* Pagination Controls */}
                    {!loading && pagination.totalPages > 1 && (
                        <div className="mt-12 flex justify-center">
                           <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious onClick={() => handlePageChange(pagination.currentPage - 1)} disabled={pagination.currentPage === 1} />
                                    </PaginationItem>
                                    <PaginationItem>
                                        <PaginationLink>Page {pagination.currentPage} of {pagination.totalPages}</PaginationLink>
                                    </PaginationItem>
                                    <PaginationItem>
                                        <PaginationNext onClick={() => handlePageChange(pagination.currentPage + 1)} disabled={pagination.currentPage === pagination.totalPages} />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}

// Wrap the main component in Suspense, which is a Next.js best practice for pages that use searchParams
export default function CategoryPage() {
    return (
        <Suspense fallback={<CategoryPageSkeleton />}>
            <CategoryPageContent />
        </Suspense>
    );
}
