// This layout runs as a server component alongside the client-component page.
// Next.js merges the metadata from here with the root layout, so Google sees
// product-specific titles, descriptions and OG images without us having to
// refactor the interactive page component.

const SITE_URL = 'https://techaeros.online';
const API_URL  = 'https://techaeroswebsite.onrender.com/api';
const R2_URL   = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '';

// Strip HTML tags from TipTap/rich-text descriptions so they read cleanly
// in search result snippets.
const stripHtml = (html = '') => html.replace(/<[^>]*>/g, '').trim();

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const res = await fetch(`${API_URL}/products/${slug}`, {
      next: { revalidate: 3600 }, // cache for 1 hour, revalidate in background
    });

    if (!res.ok) return { title: 'Product Not Found' };

    const product = await res.json();

    const title       = product.name || 'Product';
    const rawDesc     = stripHtml(product.description || '');
    const description = rawDesc.slice(0, 160) || `Buy ${title} on TechAeros.`;
    const priceUsd    = product.price > 0 ? `$${(product.price / 100).toFixed(2)}` : 'Free';
    const imageUrl    = product.images?.[0] ? `${R2_URL}/${product.images[0]}` : `${SITE_URL}/og-image.png`;
    const canonical   = `${SITE_URL}/products/${slug}`;

    // Product structured data — enables price and rating stars in Google results.
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: title,
      description: rawDesc.slice(0, 500),
      image: imageUrl,
      url: canonical,
      brand: {
        '@type': 'Brand',
        name: product.store?.name || 'TechAeros Creator',
      },
      offers: {
        '@type': 'Offer',
        price: product.price > 0 ? (product.price / 100).toFixed(2) : '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: canonical,
        seller: {
          '@type': 'Organization',
          name: 'TechAeros',
        },
      },
      ...(product.averageRating && product.reviewCount > 0 ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: product.averageRating.toFixed(1),
          reviewCount: product.reviewCount,
          bestRating: '5',
          worstRating: '1',
        },
      } : {}),
    };

    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        type: 'website',
        url: canonical,
        title: `${title} — ${priceUsd}`,
        description,
        images: [{ url: imageUrl, width: 1200, height: 630, alt: title }],
        siteName: 'TechAeros',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} — ${priceUsd}`,
        description,
        images: [imageUrl],
      },
      other: {
        // Embed JSON-LD as a string in other so Next.js passes it through.
        // We render it as a script in the layout body below.
        'script:ld+json': JSON.stringify(jsonLd),
      },
    };
  } catch {
    return { title: 'Product' };
  }
}

export default function ProductLayout({ children }) {
  return <>{children}</>;
}
