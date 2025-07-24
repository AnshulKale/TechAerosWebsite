import Link from "next/link";
import scrollbarHide from 'tailwind-scrollbar-hide';

// This is a placeholder ProductCard. You would style this to your liking.
const ProductCard = ({ product }) => (
  <div className="flex-shrink-0 w-64 mr-4 border rounded-lg p-4">
    <div className="w-full h-32 bg-gray-200 rounded-md mb-2"></div>
    <h3 className="font-semibold">{product.name}</h3>
    <p>${product.price}</p>
  </div>
);

export default function ProductCarousel({ categoryName, products }) {
  return (
    <section className="my-12">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">{categoryName}</h2>
        <Link href={`/category/${categoryName.toLowerCase().replace(' ', '-')}`} className="text-sm font-semibold hover:underline">
          Show All
        </Link>
      </div>
      
      {/* This is the container with the fade effect */}
      <div className="relative">
        <div className="flex overflow-x-auto pb-4 -mb-4 scrollbar-hide">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        {/* Left Fade */}
        <div className="absolute top-0 left-0 h-full w-16 bg-gradient-to-r from-background to-transparent pointer-events-none"></div>
        {/* Right Fade */}
        <div className="absolute top-0 right-0 h-full w-16 bg-gradient-to-l from-background to-transparent pointer-events-none"></div>
      </div>
    </section>
  );
}