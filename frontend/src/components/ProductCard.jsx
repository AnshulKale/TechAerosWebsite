// In src/components/ProductCard.jsx

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import api from '@/lib/api'; // Your API utility

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function ProductCard({ product }) {
  const [coverImageUrl, setCoverImageUrl] = useState(null);

  useEffect(() => {
    const fetchCoverImage = async () => {
      // Check if the product has any images
      if (product.images && product.images.length > 0) {
        try {
          // Use the first image in the array as the cover image
          const imagePath = product.images[0];
          
          // Ask the backend for a secure, temporary URL for the image
          const response = await api.post('/products/download-url', { filePath: imagePath });
          
          // Set the secure URL in our state so we can display it
          setCoverImageUrl(response.data.downloadUrl);

        } catch (error) {
          console.error("Failed to fetch cover image:", error);
          // Set a placeholder if the image fails to load
          setCoverImageUrl('/placeholder-image.png'); 
        }
      } else {
        // Set a placeholder if there are no images at all
        setCoverImageUrl('/placeholder-image.png');
      }
    };

    fetchCoverImage();
  }, [product]); // Re-run this effect if the product prop changes

  return (
    <Card className="w-full overflow-hidden h-full flex flex-col group">
      <CardHeader className="p-0">
        {/* The Link now uses the real slug from the database */}
        {/* target="_blank" opens the link in a new tab */}
        <Link href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer" passHref>
          <div className="aspect-video w-full bg-muted relative">
            {coverImageUrl ? (
              <Image
              src={coverImageUrl}
              alt={product.name}
              fill // Use the modern 'fill' prop
              // Add the 'sizes' prop to describe your responsive layout
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              // Use Tailwind classes for object-fit
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              priority
            />
            ) : (
              // This is a loading skeleton effect
              <div className="w-full h-full bg-gray-200 animate-pulse"></div>
            )}
          </div>
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <Link href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer" passHref>
          <CardTitle className="text-lg font-semibold hover:underline">
            {product.name}
          </CardTitle>
        </Link>
      </CardContent>
      <CardFooter className="flex justify-between items-center p-4 pt-0">
        <p className="text-xl font-bold">${(product.price / 100).toFixed(2)}</p>
        <Button>Add to Cart</Button>
      </CardFooter>
    </Card>
  );
}