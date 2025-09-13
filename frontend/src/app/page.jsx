// In src/app/page.jsx (your homepage)

'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import ProductCarousel from "@/components/product/ProductCarousel";
import ProductGrid from "@/components/product/ProductGrid";
import HomePageSkeleton from "@/components/skeletons/HomePageSkeleton";


export default function HomePage() {
  const [categorizedProducts, setCategorizedProducts] = useState({});
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch both products and categories at the same time
        const [productsResponse, categoriesResponse] = await Promise.all([
          api.get('/products'),
          api.get('/categories') // Assuming you have an endpoint to get categories
        ]);
        
        
        const products = productsResponse.data.products;
        setProducts(products);
        const categories = categoriesResponse.data;

        // Group products by category name for easy mapping
        const groupedProducts = {};
        categories.forEach(category => {
          const productsInCategory = products.filter(p => p.category?.name === category.name);
          // Only add the category if it has products
          if (productsInCategory.length > 0) {
            groupedProducts[category.name] = productsInCategory;
          }
        });

        setCategorizedProducts(groupedProducts);

      } catch (error) {
        console.error("Failed to fetch homepage data:", error);
        // Optionally set an error state here
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    // You can replace this with a more sophisticated loading skeleton UI
    return <HomePageSkeleton />;
  }

  return (
    <>
      <section className="w-full h-[50vh] bg-gray-200 flex items-center justify-center">
        <h1 className="text-4xl font-bold">Showcase Top Products Here</h1>
      </section>

      <main className="container mx-auto px-4">
        {/* The ProductGrid now receives real product data */}
        <ProductGrid title="Featured Products" products={products} />

        <section className="w-full h-24 my-12 bg-gray-300 flex items-center justify-center">
          <p>Horizontal Ad Banner</p>
        </section>

        {/* The ProductCarousels now receive real product data, filtered by category */}
        {/* Note: Adjust the category names to match what's in your database */}
        {Object.entries(categorizedProducts).map(([categoryName, products]) => (
          <ProductCarousel
            key={categoryName}
            categoryName={categoryName}
            products={products}
          />
        ))}
      </main>
    </>
  );
}