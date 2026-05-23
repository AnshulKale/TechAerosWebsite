'use client';

import Link from "next/link";
import ProductCard from './ProductCard'; // It uses the same ProductCard for consistency
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

// Add a new prop `showViewAll` with a default value of true
export default function ProductCarousel({ categoryName, products, showViewAll = true }) {
  // If there are no products, don't render the section
  if (!products || products.length === 0) {
    return null;
  }

  // Create a URL-safe slug for the link
  const categorySlug = categoryName.toLowerCase().replace(/\s+/g, '-');

  return (
    <section className="py-8">
      <div className="flex justify-between items-center mb-6 px-1">
        <h2 className="text-2xl font-bold">{categoryName}</h2>
        {/* Conditionally render the "Show All" link based on the new prop */}
        {showViewAll && (
          <Link href={`/products?category=${categorySlug}`} className="text-sm font-semibold text-primary hover:underline">
            Show All
          </Link>
        )}
      </div>
      
      <Carousel
        opts={{
          align: "start",
          dragFree: true, // Allows for a smoother, momentum-based scroll
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-4">
          {products.map((product) => (
            <CarouselItem key={product._id} className="basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 pl-4">
              <div className="h-full">
                <ProductCard product={product} />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        {/* These buttons provide clear navigation on larger screens */}
        <CarouselPrevious className="hidden md:flex" />
        <CarouselNext className="hidden md:flex" />
      </Carousel>
    </section>
  );
}
