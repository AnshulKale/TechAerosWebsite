// In src/app/page.jsx (your homepage)

'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import ProductCarousel from "@/components/ProductCarousel";
import ProductGrid from "@/components/ProductGrid";
import HomePageSkeleton from "@/components/skeletons/HomePageSkeleton";


export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        // Fetch all products from your backend
        const response = await api.get('/products');
        setProducts(response.data.products);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []); // The empty array [] means this runs once when the page loads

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
        <ProductCarousel 
          categoryName="3D Models" 
          products={products.filter(p => p.category?.name === '3D Models')} 
        />
        <ProductCarousel 
          categoryName="Scripts" 
          products={products.filter(p => p.category?.name === 'Scripts')} 
        />
      </main>
    </>
  );
}