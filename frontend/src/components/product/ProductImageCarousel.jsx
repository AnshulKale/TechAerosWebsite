'use client';

import Image from 'next/image';

import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";


export default function ProductImageCarousel({ images }) {
  if (!images || images.length === 0) {
    return (
      <Card>
        <CardContent className="aspect-video bg-muted flex items-center justify-center p-0">
          <p className="text-muted-foreground">No images available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Carousel className="w-full">
      <CarouselContent>
        {images.map((imgSrc, index) => (
          <CarouselItem key={index}>
            <div className="p-1">
              <Card>
                <CardContent className="flex aspect-video items-center justify-center p-0">
                  <Image 
                    src={imgSrc} 
                    alt={`Product image ${index + 1}`}
                    fill
                    className="object-cover rounded-lg" 
                  />
                </CardContent>
              </Card>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="absolute left-4" />
      <CarouselNext className="absolute right-4" />
    </Carousel>
  );
}
