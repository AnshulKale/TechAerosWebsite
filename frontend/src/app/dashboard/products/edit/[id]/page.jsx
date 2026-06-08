import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import EditProductClient from './EditProductClient'; // The wrapper living in the same folder

async function getSecureProductData(productId) {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ');
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';
    const res = await fetch(`${baseUrl}/products/${productId}/edit`, {
      cache: 'no-store',
      headers: { Cookie: cookieHeader },
    });
    if (!res.ok) {
      console.error(`[EditProductPage] Product fetch failed: ${res.status}`);
      return null;
    }
    const rawProduct = await res.json();
    return {
      id: rawProduct._id,
      name: rawProduct.name,
      description: rawProduct.description,
      price: rawProduct.price,
      status: rawProduct.status,
      category: rawProduct.category,
      subCategory: rawProduct.subCategory,
      attributes: rawProduct.attributes || {},
      tags: rawProduct.tags || [],
      license: rawProduct.license || { tier: 'standard', customText: '' },
      youtubeUrls: rawProduct.youtubeUrls || [],
      images: rawProduct.images || [],
      thumbnailUrl: rawProduct.thumbnailUrl || '',
      productFiles: rawProduct.productFiles || [],
      store: rawProduct.store
    };
  } catch (err) {
    console.error('[EditProductPage] Failed to fetch product:', err.message);
    return null;
  }
}

async function getSecureCategories() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';
    const res = await fetch(`${baseUrl}/categories`, { next: { revalidate: 3600 } });
    if (!res.ok) {
      console.error(`[EditProductPage] Categories fetch failed: ${res.status}`);
      return [];
    }
    const rawCategories = await res.json();
    return rawCategories.map(cat => ({
      id: cat._id,
      name: cat.name,
      slug: cat.slug,
      parent: cat.parent || null
    }));
  } catch (err) {
    console.error('[EditProductPage] Failed to fetch categories:', err.message);
    return [];
  }
}

export default async function EditProductPage({ params }) {
  const { id } = await params;
  const [secureProduct, secureCategories] = await Promise.all([
    getSecureProductData(id),
    getSecureCategories()
  ]);

  if (!secureProduct) return notFound();

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit Product</h1>
        <p className="text-muted-foreground">Now editing: <span className="font-semibold">{secureProduct.name}</span></p>
      </div>
      
      {/* Hand off to the Client Wrapper to handle the PATCH API logic */}
      <EditProductClient 
        initialData={secureProduct} 
        initialCategories={secureCategories} 
      />
    </div>
  );
}