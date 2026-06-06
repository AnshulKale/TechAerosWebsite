'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Star, Trash2, Loader2, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

// --- Clickable star row for rating input ---
function StarInput({ value, onChange, disabled }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          className="disabled:cursor-not-allowed"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
        >
          <Star
            className={`w-7 h-7 transition-colors ${
              star <= display
                ? 'fill-amber-400 text-amber-400'
                : 'text-muted-foreground/30 hover:text-amber-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

// --- Single review row ---
function ReviewCard({ review, currentUserId, onDelete }) {
  const initials = review.user?.name?.substring(0, 2)?.toUpperCase() || '??';
  const date = new Date(review.createdAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });

  return (
    <div className="flex gap-4 py-5">
      <Avatar className="h-10 w-10 flex-shrink-0">
        <AvatarImage src={review.user?.avatarUrl} />
        <AvatarFallback>{initials}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <p className="font-semibold text-sm">{review.user?.name || 'Anonymous'}</p>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <div className="flex">
                {[1,2,3,4,5].map(i => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/20'}`} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">{date}</span>
              {review.verifiedPurchase && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  <ShoppingBag className="w-3 h-3" />
                  Verified Purchase
                </span>
              )}
            </div>
          </div>
          {currentUserId && review.user?._id === currentUserId && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(review._id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
        {review.comment && (
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
        )}
      </div>
    </div>
  );
}

// --- Main ReviewSection ---
export default function ReviewSection({ productId }) {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  // Find the current user's existing review (if any)
  const myReview = reviews.find(r => r.user?._id === user?._id);

  // Pre-fill form if user already left a review
  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setComment(myReview.comment || '');
    }
  }, [myReview?._id]);

  const fetchReviews = async () => {
    if (!productId) return;
    try {
      const { data } = await api.get(`/reviews?productId=${productId}`);
      setReviews(data);
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a star rating.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/reviews', { productId, rating, comment });
      toast.success(myReview ? 'Review updated!' : 'Review submitted!');
      await fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted.');
      setRating(0);
      setComment('');
      await fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete review.');
    }
  };

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle className="text-xl">
          Ratings & Reviews
          {reviews.length > 0 && (
            <span className="text-muted-foreground text-base font-normal ml-2">({reviews.length})</span>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-6">
        {/* Write-a-review form */}
        {isAuthenticated ? (
          <form onSubmit={handleSubmit} className="border rounded-lg p-5 mb-6 space-y-4">
            <p className="font-semibold text-sm">
              {myReview ? 'Update your review' : 'Write a review'}
            </p>
            <div>
              <p className="text-xs text-muted-foreground mb-2">Your rating</p>
              <StarInput value={rating} onChange={setRating} disabled={submitting} />
            </div>
            <div>
              <Textarea
                placeholder="Share your thoughts about this product… (optional)"
                value={comment}
                onChange={e => setComment(e.target.value)}
                disabled={submitting}
                rows={3}
                maxLength={1000}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground text-right mt-1">{comment.length}/1000</p>
            </div>
            <Button type="submit" disabled={submitting || rating === 0} size="sm">
              {submitting && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
              {myReview ? 'Update Review' : 'Submit Review'}
            </Button>
          </form>
        ) : (
          <div className="border rounded-lg p-5 mb-6 text-center">
            <p className="text-muted-foreground text-sm">
              <Link href="/login" className="text-primary font-medium hover:underline">Sign in</Link>
              {' '}to leave a review.
            </p>
          </div>
        )}

        {/* Review list */}
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading reviews…
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-muted-foreground text-sm py-4">No reviews yet. Be the first!</p>
        ) : (
          <div className="divide-y">
            {reviews.map(review => (
              <ReviewCard
                key={review._id}
                review={review}
                currentUserId={user?._id}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
