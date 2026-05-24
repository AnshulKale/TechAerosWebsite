export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Keep private/authenticated pages out of Google's index.
        // There's nothing useful for a crawler on these routes.
        disallow: [
          '/dashboard/',
          '/account-settings/',
          '/admin/',
          '/cart/',
          '/purchases/',
          '/api/',
        ],
      },
    ],
    sitemap: 'https://techaeros.online/sitemap.xml',
  };
}
