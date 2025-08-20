'use client';

import { useImpressionTracker } from '@/hooks/useImpressionTracker';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();

  // 1. Call the impression tracker hook to get the ref.
  // It will automatically handle logging the impression when the card is viewed.
  const impressionRef = useImpressionTracker(product?._id, product?.store?._id);

  // 2. Construct the public image URL directly.
  // This is the performant way to load public thumbnails. Your API should provide
  // 'product.thumbnailUrl' as the direct path to the file in your R2 bucket.
  const thumbnailUrl = product?.thumbnailUrl
    ? `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${product.thumbnailUrl}`
    : '/placeholder-image.png'; // A fallback image

  const handleAddToCart = (e) => {
    // Prevent the parent Link from navigating when the button is clicked.
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
  };

  // A small guard to prevent errors if product data is incomplete
  if (!product || !product.store) {
    return null;
  }

  return (
    // 3. Attach the ref from the hook to the main Card element.
    // This allows the Intersection Observer to track its visibility.
    <Card ref={impressionRef} className="w-full overflow-hidden h-full flex flex-col group">
      <CardHeader className="p-0">
        <Link href={`/products/${product.slug}`} passHref>
          <div className="aspect-video w-full bg-muted relative">
            <Image
              src={thumbnailUrl}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              // Removed the 'priority' prop. It should only be used for the most
              // important "above-the-fold" image on a page, not for every grid item.
            />
          </div>
        </Link>
      </CardHeader>

      <CardContent className="p-4 flex-grow">
        <Link href={`/products/${product.slug}`} passHref>
          <CardTitle className="text-lg font-semibold hover:underline truncate">
            {product.name}
          </CardTitle>
        </Link>
        <Link href={`/store/${product.store.slug}`} passHref>
            <p className="text-sm text-muted-foreground hover:underline">{product.store.name}</p>
        </Link>
      </CardContent>

      <CardFooter className="flex justify-between items-center p-4 pt-0">
        <p className="text-xl font-bold">
            {product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}
        </p>
        <Button onClick={handleAddToCart}>Add to Cart</Button>
      </CardFooter>
    </Card>
  );
}