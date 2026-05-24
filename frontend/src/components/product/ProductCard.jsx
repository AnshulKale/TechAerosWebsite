'use client';

import { useImpressionTracker } from '@/hooks/useImpressionTracker';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import ImageWithLoader from '@/components/shared/ImageWithLoader'; // Import the new component

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { assetUrl } from '@/lib/assetUrl';
import { Star, ShoppingCart } from 'lucide-react';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const impressionRef = useImpressionTracker(product?._id, product?.store?._id);

  const thumbnailUrl = assetUrl(product?.thumbnailUrl) || '/placeholder-image.svg';

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
  };

  if (!product || !product.store) {
    return null;
  }

  return (
    <Card ref={impressionRef} className="w-full overflow-hidden h-full flex flex-col group">
      <CardHeader className="p-0">
        <Link href={`/products/${product.slug}`} passHref>
          <div className="aspect-video w-full bg-muted relative">
            {/* Replace the Image component with ImageWithLoader */}
            <ImageWithLoader
              src={thumbnailUrl}
              alt={product.name}
              className="group-hover:scale-105 transition-transform duration-300"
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
        {product.stats?.reviews > 0 && (
          <div className="flex items-center gap-1 mt-2">
            {[1,2,3,4,5].map(i => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${i <= Math.round(product.stats.rating) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`}
              />
            ))}
            <span className="text-xs text-muted-foreground ml-1">
              {product.stats.rating.toFixed(1)} ({product.stats.reviews})
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex justify-between items-center p-3 pt-0 gap-2">
        <p className="text-base font-bold truncate">
          {product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}
        </p>
        <Button size="icon" className="shrink-0 h-8 w-8" onClick={handleAddToCart} title="Add to Cart">
          <ShoppingCart className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}