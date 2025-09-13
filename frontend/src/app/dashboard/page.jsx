'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, Eye } from 'lucide-react';
// Child Components
import CreateStoreForm from '@/components/dashboard/CreateStoreForm';
import ProductList from '@/components/dashboard/ProductList';
import UploadProductForm from '@/components/dashboard/UploadProductForm';
import StoreSettings from '@/components/dashboard/StoreSettings'
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';
import AnalyticsTab from '@/components/dashboard/AnalyticsTab';
import PayoutsTab from '@/components/dashboard/PayoutsTab';
import OrderListTab from '@/components/dashboard/OrderListTab';

export default function DashboardPage() {
    const [stores, setStores] = useState([]);
    const [selectedStore, setSelectedStore] = useState(null);
    const [activeTab, setActiveTab] = useState('products');
    const [view, setView] = useState('list');
    const [categories, setCategories] = useState([]);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);

    useEffect(() => {
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const [storesRes, categoriesRes] = await Promise.all([
                    api.get('/stores/mystores'),
                    api.get('/categories')
                ]);
                setStores(storesRes.data);
                setCategories(categoriesRes.data);
                if (storesRes.data.length > 0) {
                    setSelectedStore(storesRes.data[0]);
                }
            } catch (error) { console.error("Failed to fetch initial data", error); }
            finally { setLoading(false); }
        };
        fetchInitialData();
    }, []);

    useEffect(() => {
        if (selectedStore) {
            setLoadingProducts(true);
            api.get(`/products/mystore/${selectedStore._id}`)
                .then(res => setProducts(res.data))
                .catch(err => console.error("Failed to fetch products for store", err))
                .finally(() => setLoadingProducts(false));
        }
    }, [selectedStore]);

    const handleProductDelete = (productId) => setProducts(products.filter(p => p._id !== productId));
    const handleStoreCreated = (newStore) => {
        setStores([...stores, newStore]);
        setSelectedStore(newStore);
        setShowCreateForm(false);
    };
    const handleStoreUpdate = (updatedStore) => {
        const updatedStores = stores.map(s => s._id === updatedStore._id ? updatedStore : s);
        setStores(updatedStores);
        setSelectedStore(updatedStore);
    };
    const handleUploadSuccess = () => {
        setLoadingProducts(true);
        api.get(`/products/mystore/${selectedStore._id}`)
            .then(res => setProducts(res.data))
            .catch(err => console.error(err))
            .finally(() => {
                setLoadingProducts(false);
                setView('list');
            });
    };
    
    const handleTabClick = (tabName) => {
        setActiveTab(tabName);
        setView('list'); // Reset view state on any tab change
    };

    const renderContent = () => {
        if (showCreateForm) {
            return <CreateStoreForm onStoreCreated={handleStoreCreated} onCancel={() => setShowCreateForm(false)} />;
        }
        if (!selectedStore && !loading) {
            return (
                <Card className="text-center p-8">
                    <CardHeader>
                        <CardTitle>Welcome!</CardTitle>
                        <CardDescription className="mt-2 mb-4">You don't have any stores yet. Create one to start selling.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={() => setShowCreateForm(true)}>Create Your First Store</Button>
                    </CardContent>
                </Card>
            );
        }
        if (selectedStore) {
            switch (activeTab) {
                case 'products':
                    if (view === 'upload') {
                        return <UploadProductForm store={selectedStore} categories={categories} onUploadSuccess={handleUploadSuccess} onCancel={() => setView('list')} />;
                    }
                    return <ProductList store={selectedStore} products={products} loading={loadingProducts} onProductDelete={handleProductDelete} onAddNewProduct={() => setView('upload')} />;
                case 'store-settings':
                    return <StoreSettings store={selectedStore} onStoreUpdate={handleStoreUpdate} />;
                case 'analytics':
                    return <AnalyticsTab store={selectedStore} />;
                case 'orders':
                    return <OrderListTab store={selectedStore} />;
                case 'payouts':
                    return <PayoutsTab store={selectedStore} setActiveTab={setActiveTab} />;
                default:
                    return null;
            }
        }
        return null;
    };
    
    if (loading) return <DashboardSkeleton />;

    return (
        <div className="grid grid-cols-1 md:grid-cols-5">
            <aside className="md:col-span-1 border-r min-h-screen p-6">
                <div className="sticky top-24">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold">My Stores</h2>
                        <Button variant="ghost" size="icon" onClick={() => setShowCreateForm(true)}>
                            <PlusCircle className="h-4 w-4" />
                        </Button>
                    </div>
                    {stores.length > 0 && (
                        <Select value={selectedStore?._id} onValueChange={(storeId) => setSelectedStore(stores.find(s => s._id === storeId))}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a store..." />
                            </SelectTrigger>
                            <SelectContent>
                                {stores.map(s => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )}
                    {selectedStore && (
                        <Button variant="outline" size="sm" asChild className="w-full mt-2">
                            <Link href={`/store/${selectedStore.slug}`}>
                                <Eye className="mr-2 h-4 w-4" /> View Store
                            </Link>
                        </Button>
                    )}
                    <div className="flex flex-col space-y-2 mt-6">
                        <Button variant={activeTab === 'products' ? 'secondary' : 'ghost'} onClick={() => handleTabClick('products')} className="justify-start">Products</Button>
                        <Button variant={activeTab === 'store-settings' ? 'secondary' : 'ghost'} onClick={() => handleTabClick('store-settings')} className="justify-start">Store Settings</Button>
                        <Button variant={activeTab === 'analytics' ? 'secondary' : 'ghost'} onClick={() => handleTabClick('analytics')} className="justify-start">Analytics</Button>
                        <Button variant={activeTab === 'orders' ? 'secondary' : 'ghost'} onClick={() => handleTabClick('orders')} className="justify-start">Orders</Button>
                        <Button variant={activeTab === 'payouts' ? 'secondary' : 'ghost'} onClick={() => handleTabClick('payouts')} className="justify-start">Payouts</Button>
                    </div>
                </div>
            </aside>
            <main className="md:col-span-4 p-8">
                {renderContent()}
            </main>
        </div>
    );
};