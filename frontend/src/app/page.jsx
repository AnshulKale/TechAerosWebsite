import Image from "next/image";
import ProductCarousel from "@/components/product/ProductCarousel";
import ProductGrid from "@/components/product/ProductGrid";


const HERO_IMAGE_URL = '/TechAeros Banner.png' || '';
const AD_BANNER_URL = '/TechAerosSmallBanner.png' || '';


async function fetchProducts(){
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';
  const res = await fetch(`${baseUrl}/products`, {
    next: {
      revalidate: 60
    },
  });

  if(!res.ok) throw new Error('Failed to fetch products');
  return res.json();
}

async function fetchCategories(){
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';
  const res = await fetch(`${baseUrl}/categories`, {
    cache: 'no-store'
  });

  if(!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}

export default async function HomePage() {
    const [productsResponse, categoriesResponse] = await Promise.all([
            fetchProducts(),
            fetchCategories(),
    ]);

    const products = productsResponse.products ?? [];

    console.log("--- NEXT.JS SSR DEBUG ---");
    console.log(`Found ${products.length} published products.`);
    
    const categories = categoriesResponse.data ?? [];
    console.log(`Found ${Array.isArray(categories) ? categories.length : 0} categories.`);

    const groupedProducts = {};
    categories.forEach(category => {
      const productsInCategory = products.filter(p => p.category?.name === category.name);
      if (productsInCategory.length > 0) 
      {
        groupedProducts[category.name] = productsInCategory;
      }
    });

    console.log(`Generated ${Object.keys(groupedProducts).length} category rows.`);
    console.log("-------------------------");

    return (
    <>
      {/* Hero banner — full image visible on all screen sizes */}
      <section className="w-full bg-gray-900 overflow-hidden">
        {HERO_IMAGE_URL ? (
          <Image
            src={HERO_IMAGE_URL}
            alt="Hero Banner"
            width={1920}
            height={800}
            className="w-full h-auto block object-contain sm:object-cover sm:h-[45vh]"
          />
        ) : (
          <div className="h-48 sm:h-[45vh] bg-gradient-to-br from-gray-800 to-gray-900" />
        )}
      </section>

      <main className="container mx-auto px-4">
        <ProductGrid title="Featured Products" products={products} />

        {/* Ad banner — shows full image on mobile, fixed height on desktop */}
        <section className="w-full my-12 rounded-xl overflow-hidden bg-gray-800">
          {AD_BANNER_URL ? (
            <img
              src={AD_BANNER_URL}
              alt="Banner"
              className="w-full h-auto block object-contain sm:object-cover sm:h-24"
            />
          ) : (
            <p className="text-gray-500 text-sm py-8 text-center">Set NEXT_PUBLIC_AD_BANNER_URL in .env.local to show a banner here</p>
          )}
        </section>

        {/* The ProductCarousels now receive real product data, filtered by category */}
        {Object.entries(groupedProducts).map(([categoryName, categoryProducts]) => (
          <ProductCarousel
            key={categoryName}
            categoryName={categoryName}
            products={categoryProducts}
          />
        ))}
      </main>
    </>
    );
}

  