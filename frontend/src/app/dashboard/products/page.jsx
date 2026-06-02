'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useDashboard } from '@/context/dashboard/DashboardContext';

// Component Imports
import ProductList from '@/components/dashboard/ProductList';
import UploadProductForm from '@/components/dashboard/UploadProductForm';
import { Skeleton } from '@/components/ui/skeleton';

// A simple skeleton loader for the product list
const ProductListSkeleton = () => (
    <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
    </div>
);

export default function ProductsPage() {
    const { selectedStore, loading: dashboardLoading } = useDashboard();
    
    const [view, setView] = useState('list'); // 'list' or 'upload'
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(true);

    const fetchProductsForStore = async () => {
        if (!selectedStore) return;

        // --- Stale-while-revalidate ---
        // Step 1: Paint from cache immediately so the page feels instant
        const cacheKey = `ta_products_${selectedStore._id}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
            try {
                setProducts(JSON.parse(cached));
                setLoadingProducts(false); // skip spinner — we already have data
            } catch (_) {
                // corrupt cache entry, ignore and fall through to normal load
            }
        } else {
            setLoadingProducts(true); // first-ever load for this store — show skeleton
        }

        // Step 2: Fetch fresh data silently in the background
        try {
            const [productsRes, categoriesRes] = await Promise.all([
                api.get(`/products/mystore/${selectedStore._id}`),
                api.get('/categories/')
            ]);
            setProducts(productsRes.data);
            setCategories(categoriesRes.data);
            // Persist for next visit
            localStorage.setItem(cacheKey, JSON.stringify(productsRes.data));
        } catch (err) {
            console.error("Failed to fetch products or categories", err);
        } finally {
            setLoadingProducts(false);
        }
    };

    // Fetch products whenever the selected store changes
    useEffect(() => {
        fetchProductsForStore();
    }, [selectedStore]);

    const handleProductDelete = (productId) => {
        setProducts(currentProducts => {
            const updated = currentProducts.filter(p => p._id !== productId);
            if (selectedStore) localStorage.setItem(`ta_products_${selectedStore._id}`, JSON.stringify(updated));
            return updated;
        });
    };
    
    const handleUploadSuccess = () => {
        fetchProductsForStore(); // Refetch products to show the new one
        setView('list'); // Switch back to the list view
    };

    if (dashboardLoading) return <ProductListSkeleton />;
    if (!selectedStore) return <div>Please select a store to manage products.</div>;

    if (view === 'upload') {
        return (
            <UploadProductForm 
                store={selectedStore} 
                categories={categories} 
                onUploadSuccess={handleUploadSuccess} 
                onCancel={() => setView('list')} 
            />
        );
    }

    return (
        <ProductList 
            store={selectedStore} 
            products={products} // Now we pass the fetched products
            loading={loadingProducts} 
            onProductDelete={handleProductDelete} 
            onAddNewProduct={() => setView('upload')} 
        />
    );
}