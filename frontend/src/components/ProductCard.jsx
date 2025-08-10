'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import api from '@/lib/api';
import { useCart } from '@/context/CartContext'; // 1. Import the useCart hook

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function ProductCard({ product }) {
  const { addToCart } = useCart(); // 2. Get the addToCart function
  const [coverImageUrl, setCoverImageUrl] = useState(null);

  useEffect(() => {
    const fetchCoverImage = async () => {
      if (product.images && product.images.length > 0) {
        try {
          const imagePath = product.images[0];
          const response = await api.post('/products/download-url', { filePath: imagePath });
          setCoverImageUrl(response.data.downloadUrl);
        } catch (error) {
          console.error("Failed to fetch cover image:", error);
          setCoverImageUrl('/placeholder-image.png'); 
        }
      } else {
        setCoverImageUrl('/placeholder-image.png');
      }
    };
    fetchCoverImage();
  }, [product]);

  const handleAddToCart = (e) => {
    e.preventDefault(); // Prevent the link from navigating
    e.stopPropagation(); // Stop the event from bubbling up to the parent Link
    addToCart(product);
  };

  return (
    <Card className="w-full overflow-hidden h-full flex flex-col group">
      <CardHeader className="p-0">
        <Link href={`/products/${product.slug}`} passHref>
          <div className="aspect-video w-full bg-muted relative">
            {coverImageUrl ? (
              <Image
                src={coverImageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                priority
              />
            ) : (
              <div className="w-full h-full bg-gray-200 animate-pulse"></div>
            )}
          </div>
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <Link href={`/products/${product.slug}`} passHref>
          <CardTitle className="text-lg font-semibold hover:underline">
            {product.name}
          </CardTitle>
        </Link>
      </CardContent>
      <CardFooter className="flex justify-between items-center p-4 pt-0">
        <p className="text-xl font-bold">${(product.price / 100).toFixed(2)}</p>
        {/* 3. Make the button functional */}
        <Button onClick={handleAddToCart}>Add to Cart</Button>
      </CardFooter>
    </Card>
  );
}
