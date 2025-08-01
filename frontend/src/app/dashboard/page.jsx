'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link'; // Make sure Link is imported
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, Eye } from 'lucide-react';

// Form for creating a new store
const CreateStoreForm = ({ onStoreCreated, onCancel }) => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const response = await api.post('/stores', { name, slug });
      onStoreCreated(response.data);
    } catch (error) { console.error("Failed to create store", error); } 
    finally { setLoading(false); }
  };
  return (
    <Card className="w-full">
      <CardHeader><CardTitle>Create a New Store</CardTitle><CardDescription>Give your new store a name and a unique URL.</CardDescription></CardHeader>
      <CardContent><form onSubmit={handleCreate} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="name">Store Name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="slug">Store URL</Label><Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} required /></div>
        <div className="flex gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Store'}</Button></div>
      </form></CardContent>
    </Card>
  );
};

// Component for the "Store Settings" tab
const StoreSettings = ({ store }) => {
    const [name, setName] = useState(store.name);
    const [description, setDescription] = useState(store.description || '');

    const handleSaveChanges = async (e) => {
        e.preventDefault();
        // Add R2 upload logic for banner/avatar here
        try {
            await api.patch(`/stores/${store._id}`, { name, description });
            alert('Store updated successfully!');
        } catch (error) {
            console.error('Failed to update store', error);
        }
    };

    return (
        <Card>
            <CardHeader><CardTitle>Settings for "{store.name}"</CardTitle></CardHeader>
            <CardContent>
                <form onSubmit={handleSaveChanges} className="space-y-6">
                  <div className="space-y-2"><Label htmlFor="name">Store Name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
                  <div className="space-y-2"><Label>Store Banner</Label><Input type="file" /></div>
                  <div className="space-y-2"><Label>Store Avatar</Label><Input type="file" /></div>
                  <Button type="submit">Save Changes</Button>
                </form>
            </CardContent>
        </Card>
    );
};

// Component for the "Products" tab
const ProductList = ({ storeId }) => {
    const [products, setProducts] = useState([]);
    useEffect(() => {
        if (storeId) {
            api.get(`/products/mystore/${storeId}`)
                .then(response => setProducts(response.data))
                .catch(err => console.error("Failed to fetch products", err));
        }
    }, [storeId]);
    return (
        <Card>
            <CardHeader><CardTitle>My Products</CardTitle><CardDescription>Manage all assets for this store.</CardDescription></CardHeader>
            <CardContent><Table>{/* ... Table JSX from your file ... */}</Table></CardContent>
        </Card>
    );
};


export default function DashboardPage() {
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);
  const [activeTab, setActiveTab] = useState('products');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchStores = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/stores/mystores');
        setStores(data);
        if (data.length > 0) { 
            setSelectedStore(data[0]); 
        } else {
            // If user has no stores, prompt them to create one
            setShowCreateForm(true);
        }
      } catch (error) { console.error("Failed to fetch stores", error); } 
      finally { setLoading(false); }
    };
    fetchStores();
  }, []);

  const handleStoreCreated = (newStore) => {
    setStores([...stores, newStore]);
    setSelectedStore(newStore);
    setShowCreateForm(false);
  };

  const renderContent = () => {
    if (showCreateForm) {
        return <CreateStoreForm onStoreCreated={handleStoreCreated} onCancel={() => setShowCreateForm(false)} />;
    }
    if (!selectedStore) {
        return (
            <div className="text-center">
                <h2 className="text-2xl font-semibold">Welcome to your Dashboard</h2>
                <p className="mt-2 text-muted-foreground">Create a store to get started.</p>
                <Button className="mt-4" onClick={() => setShowCreateForm(true)}>Create First Store</Button>
            </div>
        );
    }
    switch (activeTab) {
      case 'products':
        return <ProductList storeId={selectedStore._id} />;
      case 'store-settings':
        return <StoreSettings store={selectedStore} />;
      case 'analytics':
        return <Card><CardHeader><CardTitle>Analytics for {selectedStore.name}</CardTitle></CardHeader></Card>;
      default: return null;
    }
  };

  if (loading) return <div>Loading Dashboard...</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-5">
      <aside className="md:col-span-1 border-r min-h-screen p-6">
        <div className="sticky top-24">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">My Stores</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowCreateForm(true)}><PlusCircle className="h-4 w-4" /></Button>
            </div>
            {stores.length > 0 && (
                <Select value={selectedStore?._id} onValueChange={(storeId) => setSelectedStore(stores.find(s => s._id === storeId))}>
                    <SelectTrigger><SelectValue placeholder="Select a store..." /></SelectTrigger>
                    <SelectContent>{stores.map(s => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
            )}
            
            <div className="flex items-center gap-2 mt-2">
                {selectedStore && (
                    <Button variant="outline" size="sm" asChild className="w-full">
                        <Link href={`/store/${selectedStore.slug}`}>
                            <Eye className="mr-2 h-4 w-4" /> View Store
                        </Link>
                    </Button>
                )}
            </div>

            <div className="flex flex-col space-y-2 mt-6">
                <Button variant={activeTab === 'products' ? 'secondary' : 'ghost'} onClick={() => setActiveTab('products')} className="justify-start">Products</Button>
                <Button variant={activeTab === 'store-settings' ? 'secondary' : 'ghost'} onClick={() => setActiveTab('store-settings')} className="justify-start">Store Settings</Button>
                <Button variant={activeTab === 'analytics' ? 'secondary' : 'ghost'} onClick={() => setActiveTab('analytics')} className="justify-start">Analytics</Button>
            </div>
        </div>
      </aside>
      <main className="md:col-span-4 p-8">
        {renderContent()}
      </main>
    </div>
  );
}