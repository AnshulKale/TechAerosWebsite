// In app/products/[slug]/page.jsx

'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useRouter, useParams } from 'next/navigation';

// Import the new components
import ProductImageCarousel from '@/components/product/ProductImageCarousel';
import ProductDetails from '@/components/product/ProductDetails';
import CommentsSection from '@/components/product/CommentsSection';

import { Button } from '@/components/ui/button';

export default function ProductPage() {
    const params = useParams(); // This is the correct way
    const [product, setProduct] = useState(null);
    const [viewableImageUrls, setViewableImageUrls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchProductAndImageUrls = async () => {
            if (!params.slug) return;
            try {
                setLoading(true);
                const response = await api.get(`/products/${params.slug}`);
                const productData = response.data;
                setProduct(productData);

                if (productData.images && productData.images.length > 0) {
                    const urlPromises = productData.images.map(imagePath =>
                        api.post('/products/download-url', { filePath: imagePath })
                    );
                    const responses = await Promise.all(urlPromises);
                    const urls = responses.map(res => res.data.downloadUrl);
                    setViewableImageUrls(urls);
                }
            } catch (err) {
                setError('Failed to load product. It may not exist.');
            } finally {
                setLoading(false);
            }
        };
        fetchProductAndImageUrls();
    }, [params.slug]);

    const handleDownload = async (file) => {
        try {
            const response = await api.post('/products/download-url', {
                filePath: file.filePath
            });
            const { downloadUrl } = response.data;
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.setAttribute('download', file.fileName);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            setError("Download failed. Please try again later.");
        }
    };

    if (loading) return <div className="container text-center py-20">Loading...</div>;
    if (error) return <div className="container text-center py-20 text-red-500">{error}</div>;
    if (!product) return <div className="container text-center py-20">Product not found.</div>;

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl space-y-8">

            {/* --- Product Header --- */}
            <div>
                <p className="text-sm text-muted-foreground">
                    {product.category ? product.category.name : 'Uncategorized'}
                </p>
                <h1 className="text-4xl font-extrabold tracking-tight">{product.name}</h1>
            </div>

            {/* Use the ProductImageCarousel component */}
            <ProductImageCarousel images={viewableImageUrls} />

            {/* --- Purchase Card --- */}
            <div className="border rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="text-3xl font-bold">${(product.price / 100).toFixed(2)}</p>
                <Button size="lg" className="w-full md:w-auto h-12 text-lg flex-grow">
                    Add to Cart
                </Button>
            </div>

            {/* Use the ProductDetails component */}
            <ProductDetails
                description={product.description}
                attributes={product.attributes}
                tags={product.tags}
                files={product.productFiles}
                license={product.license}
                author={product.store.owner}
                uploadDate={product.createdAt}
                onDownload={handleDownload}
            />

            {/* Use the CommentsSection component */}
            <CommentsSection productId={product._id} />
        </div>
    );
}