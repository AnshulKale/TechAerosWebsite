'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import ProductCarousel from "@/components/product/ProductCarousel";
import ProductGrid from "@/components/product/ProductGrid";
import HomePageSkeleton from "@/components/skeletons/HomePageSkeleton";

// --- Banner config ---
// Set these in your .env.local file to show real images:
//   NEXT_PUBLIC_HERO_IMAGE_URL=https://pub-xxx.r2.dev/banners/hero.jpg
//   NEXT_PUBLIC_AD_BANNER_URL=https://pub-xxx.r2.dev/banners/ad.jpg
const HERO_IMAGE_URL = '/TechAeros Banner.png' || '';
const AD_BANNER_URL = '/TechAerosSmallBanner.png' || '';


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
      {/* Hero banner — set NEXT_PUBLIC_HERO_IMAGE_URL in .env.local */}
      <section className="w-full h-[50vh] bg-gray-900 flex items-center justify-center relative overflow-hidden">
        {HERO_IMAGE_URL ? (
          <img src={HERO_IMAGE_URL} alt="Hero Banner" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
        )}
        <div className="relative z-10 text-center px-4">
          {/* <h1 className="text-4xl md:text-5xl font-bold text-white drop-shadow-lg">
            Premium Game Dev Assets
          </h1>
          <p className="mt-3 text-lg text-gray-300 drop-shadow">
            3D Models, Audio, GFX, VFX &amp; more — built for Roblox creators
          </p> */}
        </div>
      </section>

      <main className="container mx-auto px-4">
        <ProductGrid title="Featured Products" products={products} />

        {/* Ad banner — set NEXT_PUBLIC_AD_BANNER_URL in .env.local */}
        <section className="w-full my-12 rounded-xl overflow-hidden bg-gray-800 flex items-center justify-center relative" style={{ minHeight: '96px' }}>
          {AD_BANNER_URL ? (
            <img src={AD_BANNER_URL} alt="Banner" className="w-full h-full object-cover" />
          ) : (
            <p className="text-gray-500 text-sm py-8">Set NEXT_PUBLIC_AD_BANNER_URL in .env.local to show a banner here</p>
          )}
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