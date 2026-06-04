'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import Image from 'next/image';
import { getVisitorId } from '@/lib/visitorId';
import { assetUrl } from '@/lib/assetUrl';
import Lightbox from 'yet-another-react-lightbox';
import "yet-another-react-lightbox/styles.css";

const getYouTubeId = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  return match ? match[1] : null;
};

export default function MediaGallery({ product }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [openLightbox, setOpenLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Log product view on mount
  useEffect(() => {
    const visitorId = getVisitorId();
    api.post(`products/${product._id}/view`, {
      storeId: product.store?._id,
      visitorId,
    }).catch(() => {});
  }, [product._id]);

  const videoItems = (product.youtubeUrls || [])
    .map(url => ({ type: 'youtube', url, ytId: getYouTubeId(url) }))
    .filter(v => v.ytId);

  const imageItems = (product.images || []).map((img, i) => ({
    type: 'image',
    url: assetUrl(img),
    imageIndex: i,
  }));

  const mediaItems = [...videoItems, ...imageItems];
  const lightboxSlides = (product.images || []).map(img => ({ src: assetUrl(img) }));

  // Preload the next 3 image items whenever the active index changes.
  // Uses native Image constructor so the browser fetches and caches them in the background.
  useEffect(() => {
    for (let i = 1; i <= 3; i++) {
      const next = mediaItems[activeIndex + i];
      if (next?.type === 'image') {
        const img = new window.Image();
        img.src = next.url;
      }
    }
  }, [activeIndex]);

  if (mediaItems.length === 0) return null;

  const active = mediaItems[activeIndex];

  return (
    <>
      <div className="space-y-3">

        {/* ── Main display ── */}
        <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-muted border">
          {active.type === 'youtube' ? (
            <iframe
              key={active.url}
              src={`https://www.youtube.com/embed/${active.ytId}`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title="Product video"
            />
          ) : (
            <button
              type="button"
              className="w-full h-full block"
              onClick={() => { setLightboxIndex(active.imageIndex); setOpenLightbox(true); }}
              aria-label="Open image fullscreen"
            >
              <Image
                key={active.url}
                src={active.url}
                alt={`${product.name} preview`}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover"
                priority
              />
            </button>
          )}
        </div>

        {/* ── Thumbnail strip ── */}
        {mediaItems.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {mediaItems.map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveIndex(i)}
                className={`relative flex-shrink-0 w-[140px] aspect-video rounded-md overflow-hidden border-2 transition-all duration-150 ${
                  activeIndex === i
                    ? 'border-primary ring-1 ring-primary ring-offset-1'
                    : 'border-border opacity-70 hover:opacity-100 hover:border-muted-foreground'
                }`}
              >
                {item.type === 'youtube' ? (
                  <>
                    {/* YouTube thumbnails are external — keep as plain img */}
                    <img
                      src={`https://img.youtube.com/vi/${item.ytId}/mqdefault.jpg`}
                      alt="Video thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shadow">
                        <svg className="w-3 h-3 text-black ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  </>
                ) : (
                  <Image
                    src={item.url}
                    alt={`Thumbnail ${i + 1}`}
                    fill
                    sizes="140px"
                    className="object-cover"
                  />
                )}
              </button>
            ))}
          </div>
        )}

      </div>

      <Lightbox
        open={openLightbox}
        close={() => setOpenLightbox(false)}
        slides={lightboxSlides}
        index={lightboxIndex}
      />
    </>
  );
}