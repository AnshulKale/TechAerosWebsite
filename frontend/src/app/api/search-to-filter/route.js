import { NextResponse } from 'next/server';
import algoliasearch from 'algoliasearch';

// Initialize the Algolia client on the server-side using your ADMIN key.
// We use the admin key here because this is a trusted, server-to-server operation.
const client = algoliasearch(
  process.env.NEXT_PUBLIC_ALGOLIA_APP_ID,
  process.env.NEXT_ALGOLIA_ADMIN_KEY
);
const index = client.initIndex('products');

export async function POST(req) {
  try {
    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    // --- The "Magic" Happens Here ---
    // 1. Perform a search with the user's query.
    // We enable rules to automatically apply filters like "gun" -> "category:Weapon".
    const { hits } = await index.search(query, {
      enableRules: true, // This is crucial for your "gun" -> "Weapon" logic
      hitsPerPage: 1, // We only need the top hit to guess the category if no rule is matched
    });

    // 2. Build the new URL
    const params = new URLSearchParams();
    params.set('query', query); // Always include the original search query

    // 3. Check if a Rule automatically applied a category filter
    // This is a simplified check. A more robust implementation would parse the `rules` object in the response.
    // For now, we'll check the category of the top hit.
    if (hits.length > 0 && hits[0].category) {
      // Assuming your category slugs are URL-friendly
      const categorySlug = hits[0].category.toLowerCase().replace(/ /g, '-');
      params.set('category', categorySlug);
    }

    // 4. Construct the final URL and send it back to the header
    const finalUrl = `/products?${params.toString()}`;

    return NextResponse.json({ url: finalUrl });

  } catch (error) {
    console.error('Search-to-filter API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
