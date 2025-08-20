'use client';

import { useEffect, useRef } from 'react';
import api from '@/lib/api';

export const useImpressionTracker = (productId, storeId) => {
  // Create a ref to attach to the element we want to observe.
  const ref = useRef(null);

  useEffect(() => {
    // Ensure we have a DOM element to observe.
    const element = ref.current;
    if (!element) return;

    // Create the observer. The callback function is triggered
    // when the element's visibility changes.
    const observer = new IntersectionObserver(
      ([entry]) => {
        // 'isIntersecting' is true if the element is in the viewport.
        if (entry.isIntersecting) {
          // Send the impression event to the backend.
          api.post('/analytics/log', {
            productId,
            storeId,
            type: 'impression',
          }).catch(err => {
            // We don't want to bother the user if this fails, just log it.
            console.error('Failed to log impression:', err);
          });

          // IMPORTANT: Unobserve the element after the impression has been logged.
          // This ensures the API call only happens ONCE per product card,
          // preventing a flood of requests as the user scrolls up and down.
          observer.unobserve(element);
        }
      },
      {
        // Options for the observer:
        // root: null means the viewport is the container.
        // threshold: 0.5 means the callback will fire when 50% of the element is visible.
        threshold: 0.5,
      }
    );

    // Start observing the element.
    observer.observe(element);

    // Cleanup function: When the component unmounts, stop observing.
    return () => {
      observer.disconnect();
    };
  }, [productId, storeId]); // Rerun the effect if the product ID or store ID changes.

  return ref;
};