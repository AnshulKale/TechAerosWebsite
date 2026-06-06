import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, FileText } from 'lucide-react';
import { assetUrl } from '@/lib/assetUrl';
import MediaGallery from '@/components/product/MediaGallery';
import ProductPurchaseCard from '@/components/product/ProductPurchaseCard';
import ProductTabs from '@/components/product/ProductTabs';
import ReviewSection from '@/components/product/ReviewSection';

// ─── SEO metadata ─────────────────────────────────────────────────────────────
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/products/${slug}`, {
    cache: 'no-store',
  });
  if (!res.ok) return {};
  const product = await res.json();
  return {
    title: `${product.name} — TechAeros`,
    description: product.description?.replace(/<[^>]+>/g, '').slice(0, 155),
  };
}

// ─── Server-side helpers (no state, pure display) ─────────────────────────────

function AttributeValue({ attr, value }) {
  if (attr.type === 'Boolean') {
    const isTrue = value === true || value === 'true';
    const isSet  = value !== undefined && value !== null && value !== '';
    if (!isSet) return <span className="text-muted-foreground/50 text-sm">—</span>;
    return isTrue
      ? <span className="text-green-500 text-sm font-medium">Yes</span>
      : <span className="text-muted-foreground/60 text-sm font-medium">No</span>;
  }
  const display = value !== undefined && value !== null && value !== '' ? String(value) : null;
  if (!display) return <span className="text-muted-foreground/50 text-sm">—</span>;
  return <span className="text-sm font-medium text-foreground">{display}</span>;
}

function TechnicalDetailsList({ product }) {
  const allApplicableAttributes = product?.subCategory?.applicableAttributes || [];
  const productAttributes = product?.attributes || {};

  if (allApplicableAttributes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        No technical details available for this category.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border">
      {allApplicableAttributes.map((attr) => (
        <div key={attr._id} className="flex items-center justify-between py-3 gap-4">
          <span className="text-sm text-muted-foreground">{attr.displayName}</span>
          <AttributeValue attr={attr} value={productAttributes[attr.name]} />
        </div>
      ))}
    </div>
  );
}

function FilesList({ files }) {
  if (!files?.length) {
    return <p className="text-sm text-muted-foreground py-4">No files listed for this product.</p>;
  }
  return (
    <div className="divide-y divide-border">
      {files.map(file => (
        <div key={file.filePath} className="flex items-center gap-3 py-3">
          <FileText className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          <span className="text-sm flex-1 truncate">{file.fileName}</span>
          <span className="text-xs font-mono uppercase bg-muted px-2 py-0.5 rounded text-muted-foreground">
            {file.fileName.split('.').pop()}
          </span>
          {file.version && file.version !== '1.0' && (
            <span className="text-xs text-muted-foreground">v{file.version}</span>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ProductPage({ params }) {
  const { slug } = await params;

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/products/${slug}`, {
    cache: 'no-store',
  });
  if (!res.ok) return notFound();
  const product = await res.json();

  return (
    <div className="container mx-auto px-4 py-8">

      {/* ── Breadcrumb ── */}
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-6 flex-wrap">
        <Link href="/products" className="hover:text-foreground transition-colors">All Products</Link>
        {product.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-foreground transition-colors">
              {product.category.name}
            </Link>
          </>
        )}
        {product.subCategory && (
          <>
            <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
            <Link href={`/products?category=${product.subCategory.slug}`} className="hover:text-foreground transition-colors">
              {product.subCategory.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
        <span className="text-foreground font-medium truncate max-w-[200px]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">

        {/* ── Gallery — client, handles lightbox internally ── */}
        <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1">
          <MediaGallery product={product} />
        </div>

        {/* ── Purchase card — client, handles cart + router ── */}
        <ProductPurchaseCard product={product} />

        {/* ── Tabs — client shell, content rendered here on server ── */}
        <div className="lg:col-span-2 lg:col-start-1 lg:row-start-2">
          <div className="space-y-10">
            <ProductTabs
              product={product}
              descriptionContent={
                <div
                  className="prose-content text-muted-foreground text-[0.9375rem]"
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              }
              technicalContent={<TechnicalDetailsList product={product} />}
              filesContent={<FilesList files={product.productFiles} />}
            />

            {/* ReviewSection is already its own client component */}
            <ReviewSection productId={product._id} />
          </div>
        </div>

      </div>
    </div>
  );
}