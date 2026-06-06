'use client';

import { useImpressionTracker } from '@/hooks/useImpressionTracker';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import ImageWithLoader from '@/components/shared/ImageWithLoader';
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

  if (!product || !product.store) return null;

  return (
    <div
      ref={impressionRef}
      className="group rounded-md border border-border bg-card overflow-hidden hover:border-primary/40 transition-colors duration-200"
    >
      {/* Thumbnail */}
      <Link href={`/products/${product.slug}`}>
        <div className="aspect-[16/9] overflow-hidden bg-black">
          <ImageWithLoader
            src={thumbnailUrl}
            alt={product.name}
            className="group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        </div>
      </Link>

      {/* Info */}
      <div className="p-3">
        <Link href={`/products/${product.slug}`}>
          <h3 className="text-sm font-semibold leading-snug truncate hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        <Link href={`/store/${product.store.slug}`}>
          <p className="text-xs text-muted-foreground mt-0.5 truncate hover:underline">
            {product.store.name}
          </p>
        </Link>

        {product.stats?.reviews > 0 && (
          <div className="flex items-center gap-0.5 mt-1.5">
            {[1, 2, 3, 4, 5].map(i => (
              <Star
                key={i}
                className={`w-3 h-3 ${
                  i <= Math.round(product.stats.rating)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-muted-foreground/20'
                }`}
              />
            ))}
            <span className="text-[10px] text-muted-foreground ml-1">
              ({product.stats.reviews})
            </span>
          </div>
        )}

        <div className="flex items-center justify-between mt-2.5">
          <span className="text-sm font-bold">
            {product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}
          </span>
          <button
            onClick={handleAddToCart}
            title="Add to cart"
            className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
