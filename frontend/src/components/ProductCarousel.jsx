'use client';

import Link from "next/link";
// 1. Import the real ProductCard component
import ProductCard from './ProductCard'; 

// 2. Import the Carousel component from shadcn/ui for a better UX
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

export default function ProductCarousel({ categoryName, products }) {
  // Don't show the section if there are no products for the category
  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className="my-12">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">{categoryName}</h2>
        <Link href={`/category/${categoryName.toLowerCase().replace(/\s+/g, '-')}`} className="text-sm font-semibold hover:underline">
          Show All
        </Link>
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
            <CarouselItem key={product._id} className="basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5 pl-4">
              <div className="h-full">
                {/* 3. Use the imported ProductCard and the correct key */}
                <ProductCard product={product} />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden md:flex" />
        <CarouselNext className="hidden md:flex" />
      </Carousel>
    </section>
  );
}