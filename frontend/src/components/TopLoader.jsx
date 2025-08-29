// frontend/src/components/TopLoader.jsx
'use client';

import { useState, useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function TopLoaderComponent() {
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Hide loader on initial load or when route changes complete
    setLoading(false);
  }, [pathname, searchParams]);

  // This effect is a bit of a trick to show the loader *before* the new page starts rendering.
  useEffect(() => {
    const handleAnchorClick = (event) => {
      const targetUrl = new URL(event.currentTarget.href);
      const currentUrl = new URL(window.location.href);

      // Only show loader for internal navigation
      if (targetUrl.origin === currentUrl.origin && targetUrl.pathname !== currentUrl.pathname) {
        setLoading(true);
      }
    };

    const handleMutation = () => {
      const anchors = document.querySelectorAll('a');
      anchors.forEach(a => a.addEventListener('click', handleAnchorClick));
    };

    // Observe the document for changes and re-apply event listeners
    const observer = new MutationObserver(handleMutation);
    observer.observe(document.body, { childList: true, subtree: true });

    // Initial application
    handleMutation();

    return () => {
      observer.disconnect();
    };
  }, [pathname]); // Rerun when pathname changes to attach to new links

  return (
    <div className={`loader-bar ${loading ? 'loading' : ''}`} />
  );
}

// Wrap the component in Suspense as recommended by Next.js when using navigation hooks
export default function TopLoader() {
    return (
        <Suspense fallback={null}>
            <TopLoaderComponent />
        </Suspense>
    );
}