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
        setLoadingProducts(true);
        try {
            const [productsRes, categoriesRes] = await Promise.all([
                api.get(`/products/mystore/${selectedStore._id}`),
                api.get('/categories/') // Fetch all categories for the upload form 
            ]);
            setProducts(productsRes.data);
            setCategories(categoriesRes.data);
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
        setProducts(currentProducts => currentProducts.filter(p => p._id !== productId));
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