// frontend/src/components/ImageWithLoader.jsx
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

export default function ImageWithLoader({ src, alt, className, ...props }) {
  const [loading, setLoading] = useState(true);

  return (
    <div className={cn("relative w-full h-full", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        className={cn(
          "object-cover transition-opacity duration-300",
          loading ? "opacity-0" : "opacity-100"
        )}
        onLoad={() => setLoading(false)}
        {...props}
      />
      {loading && (
        <div className="absolute inset-0 w-full h-full shimmer" />
      )}
    </div>
  );
}