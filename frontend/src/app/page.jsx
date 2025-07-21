import Header from "@/components/Header"; // Assuming you moved the Header to the layout
import Footer from "@/components/Footer";
import ProductCarousel from "@/components/ProductCarousel";
import ProductGrid from "@/components/ProductGrid";

// Mock data - later you will fetch this from your API
const mockProducts = [
  { id: 1, name: "Sci-Fi Character Model", price: 49.99 },
  { id: 2, name: "Advanced Character Controller", price: 29.99 },
  { id: 3, name: "Stylized Fire VFX Pack", price: 19.99 },
  { id: 4, name: "Medieval Environment Pack", price: 79.99 },
  { id: 5, name: "Combat Animation Set", price: 39.99 },
  { id: 6, name: "Inventory UI System", price: 9.99 },
];

export default function HomePage() {
  return (
    <>
      {/* The Header is likely in your layout.js file, so you might not need it here */}
      
      {/* 1. Hero Banner */}
      <section className="w-full h-[50vh] bg-gray-200 flex items-center justify-center">
        <h1 className="text-4xl font-bold">Showcase Top Products Here</h1>
      </section>

      <main className="container mx-auto px-4">
        {/* 2. Featured Grid */}
        <ProductGrid title="Featured Products" products={mockProducts} />

        {/* 3. Horizontal Ad Banner */}
        <section className="w-full h-24 my-12 bg-gray-300 flex items-center justify-center">
          <p>Horizontal Ad Banner</p>
        </section>

        {/* 4. Product Carousels */}
        <ProductCarousel categoryName="3D Models" products={mockProducts} />
        <ProductCarousel categoryName="Scripts" products={mockProducts} />
        <ProductCarousel categoryName="Animations" products={mockProducts} />
      </main>

    </>
  );
}