'use client';

import { useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import api from '@/lib/api';
import { getVisitorId } from '@/lib/visitorId'; // We still need this for unique tracking

export const useImpressionTracker = (productId, storeId) => {
  const { ref, inView } = useInView({
    threshold: 0.5,
    // This is important for performance. It ensures the event only fires once
    // per component instance as you scroll. On a page refresh, the component
    // remounts, and it will fire again, which is the correct behavior.
    triggerOnce: true, 
  });

  useEffect(() => {
    // We only act when the component is in view and we have the data we need.
    if (inView && productId && storeId) {
      
      const visitorId = getVisitorId(); // Get the unique ID for this browser.

      // --- THIS IS THE FIX ---
      // We are no longer checking sessionStorage. We send an event every time this effect runs.
      // This will now correctly log an event for every page load/refresh, allowing the
      // backend to calculate the TRUE total impressions.
      api.post('/analytics/log', {
        type: 'impression',
        productId,
        storeId,
        visitorId, // We continue to send the visitorId for the backend to use.
      }).catch(err => {
        console.error('Failed to log impression:', err);
      });
    }
  }, [inView, productId, storeId]);

  return ref;
};