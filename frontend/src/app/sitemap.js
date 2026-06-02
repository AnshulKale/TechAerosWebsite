const SITE_URL = 'https://techaeros.online';
const API_URL  = 'https://techaeroswebsite.onrender.com/api';

// Static pages with their crawl priority and update frequency.
// Priority 1.0 = most important (homepage). Google uses this as a hint,
// not a guarantee.
const STATIC_PAGES = [
  { url: SITE_URL,                  changeFrequency: 'daily',   priority: 1.0 },
  { url: `${SITE_URL}/products`,    changeFrequency: 'hourly',  priority: 0.9 },
  { url: `${SITE_URL}/register`,    changeFrequency: 'monthly', priority: 0.4 },
  { url: `${SITE_URL}/login`,       changeFrequency: 'monthly', priority: 0.3 },
  { url: `${SITE_URL}/terms`,       changeFrequency: 'monthly', priority: 0.2 },
  { url: `${SITE_URL}/privacy`,     changeFrequency: 'monthly', priority: 0.2 },
  { url: `${SITE_URL}/license`,     changeFrequency: 'monthly', priority: 0.2 },
];

export default async function sitemap() {
  const staticEntries = STATIC_PAGES.map(p => ({
    ...p,
    lastModified: new Date(),
  }));

  // Fetch products and stores in parallel. If the API is down or times out
  // during sitemap generation, we fall back to static pages only — the site
  // still works, Google just gets a smaller map until the next build.
  try {
    const [productsRes, storesRes] = await Promise.allSettled([
      fetch(`${API_URL}/products?limit=500`, { next: { revalidate: 3600 } }),
      fetch(`${API_URL}/stores?limit=200`,   { next: { revalidate: 3600 } }),
    ]);

    const productEntries = [];
    if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
      const data = await productsRes.value.json();
      for (const p of data.products || []) {
        if (p.slug) {
          productEntries.push({
            url: `${SITE_URL}/products/${p.slug}`,
            lastModified: new Date(p.updatedAt || p.createdAt || Date.now()),
            changeFrequency: 'weekly',
            priority: 0.8,
          });
        }
      }
    }

    const storeEntries = [];
    if (storesRes.status === 'fulfilled' && storesRes.value.ok) {
      const data = await storesRes.value.json();
      for (const s of (data.stores || data || [])) {
        if (s.slug) {
          storeEntries.push({
            url: `${SITE_URL}/store/${s.slug}`,
            lastModified: new Date(s.updatedAt || s.createdAt || Date.now()),
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
      }
    }

    return [...staticEntries, ...productEntries, ...storeEntries];
  } catch {
    return staticEntries;
  }
}
