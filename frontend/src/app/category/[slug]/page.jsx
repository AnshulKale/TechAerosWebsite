// In src/app/category/[slug]/page.jsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import ProductCard from '@/components/product/ProductCard';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export default function CategoryPage() {
  const params = useParams(); // Gets the slug from the URL, e.g., { slug: '3d-models' }
  const searchParams = useSearchParams(); // Gets query params like ?page=2
  const router = useRouter();
  
  const [products, setProducts] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
  });

  const page = parseInt(searchParams.get('page') || '1', 10);
  const { slug } = params;

  useEffect(() => {
    if (!slug) return;

    const fetchCategoryProducts = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/products?category=${slug}&page=${page}`);
        const { products: fetchedProducts, currentPage, totalPages } = response.data;
        
        setProducts(fetchedProducts);
        setPagination({ currentPage, totalPages });

        // Set the category name from the first product (if it exists)
        if (fetchedProducts.length > 0) {
          setCategoryName(fetchedProducts[0].category.name);
        } else {
            // Capitalize the slug as a fallback category name
            setCategoryName(slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));
        }

      } catch (error) {
        console.error("Failed to fetch category products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategoryProducts();
  }, [slug, page]); // Re-fetch data if the slug or page number changes

  const handlePageChange = (newPage) => {
    router.push(`/category/${slug}?page=${newPage}`);
  };

  if (loading) {
    return <div className="container text-center py-20">Loading products...</div>;
  }

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">{categoryName}</h1>

      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <h2 className="text-2xl font-semibold">No Products Found</h2>
          <p className="text-muted-foreground mt-2">There are no products available in this category yet.</p>
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="mt-12">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if(pagination.currentPage > 1) handlePageChange(pagination.currentPage - 1);
                  }}
                  disabled={pagination.currentPage === 1}
                />
              </PaginationItem>

              {/* Display page numbers (simplified for brevity) */}
              <PaginationItem>
                <PaginationLink href="#" isActive>
                  {pagination.currentPage}
                </PaginationLink>
              </PaginationItem>
               <PaginationItem>
                <span className="px-4">of {pagination.totalPages}</span>
               </PaginationItem>

              <PaginationItem>
                <PaginationNext 
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if(pagination.currentPage < pagination.totalPages) handlePageChange(pagination.currentPage + 1);
                  }}
                  disabled={pagination.currentPage === pagination.totalPages}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </main>
  );
}