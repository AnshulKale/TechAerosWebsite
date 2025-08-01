'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StarRatingFilter({ initialRating, onRatingChange }) {
  const [rating, setRating] = useState(initialRating || 0);
  const [hoverRating, setHoverRating] = useState(0);

  return (
    <div className="space-y-2 p-1">
        <p className="font-semibold text-sm">Rating (and up)</p>
        <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
            <Star
            key={star}
            className={cn(
                "h-6 w-6 cursor-pointer transition-colors",
                (hoverRating || rating) >= star ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
            )}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => {
                const newRating = star === rating ? 0 : star;
                setRating(newRating);
                onRatingChange(newRating);
            }}
            />
        ))}
        </div>
    </div>
  );
}