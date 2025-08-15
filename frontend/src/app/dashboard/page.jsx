'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PlusCircle, MoreHorizontal, Eye, Edit, Trash2 } from 'lucide-react';
import ImageUpload from '@/components/ImageUpload';
import FileUpload from '@/components/FileUpload';
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from '@/components/ui/separator';

// --- HELPER COMPONENTS (Defined separately for clarity and performance) ---

const CreateStoreForm = ({ onStoreCreated, onCancel }) => {
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [loading, setLoading] = useState(false);
    const handleCreate = async (e) => {
        e.preventDefault(); setLoading(true);
        try {
            const response = await api.post('/stores', { name, slug });
            onStoreCreated(response.data);
        } catch (error) { console.error('Failed to create store:', error); } 
        finally { setLoading(false); }
    };
    return (
        <Card className="w-full max-w-lg mt-6">
            <CardHeader><CardTitle>Create a New Store</CardTitle><CardDescription>Give your new store a name and a unique URL.</CardDescription></CardHeader>
            <CardContent><form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2"><Label htmlFor="name">Store Name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div className="space-y-2"><Label htmlFor="slug">Store URL</Label><Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} required /></div>
                <div className="flex gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Store'}</Button></div>
            </form></CardContent>
        </Card>
    );
};

const ProductList = ({ store, products, loading, onProductDelete, onAddNewProduct }) => {
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [productToDelete, setProductToDelete] = useState(null);
    const openDeleteConfirm = (product) => { setProductToDelete(product); setIsAlertOpen(true); };
    const handleDelete = async () => {
        if (!productToDelete) return;
        try {
            await api.delete(`/products/${productToDelete._id}`);
            onProductDelete(productToDelete._id);
        } catch (error) { console.error('Failed to delete product:', error); } 
        finally { setIsAlertOpen(false); setProductToDelete(null); }
    };
    if (loading) return <p>Loading products...</p>;
    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>My Products</CardTitle>
                        <CardDescription>Manage all assets for "{store.name}"</CardDescription>
                    </div>
                    <Button onClick={onAddNewProduct}><PlusCircle className="mr-2 h-4 w-4" /> Add New Product</Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead className="w-[80px]">Image</TableHead><TableHead>Name</TableHead><TableHead>Status</TableHead><TableHead>Price</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {products.map(product => (
                                <TableRow key={product._id}>
                                    <TableCell><div className="w-16 h-16 bg-muted rounded-md overflow-hidden">{product.thumbnailUrl && (<img src={`${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${product.thumbnailUrl}`} alt={product.name} className="w-full h-full object-cover" />)}</div></TableCell>
                                    <TableCell className="font-medium">{product.name}</TableCell>
                                    <TableCell>{product.isPublished ? "Published" : "Draft"}</TableCell>
                                    <TableCell>{product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}</TableCell>
                                    <TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem asChild><Link href={`/dashboard/products/edit/${product._id}`}><Edit className="mr-2 h-4 w-4" /> Edit</Link></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onClick={() => openDeleteConfirm(product)} className="text-red-600"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone. This will permanently delete the product "{productToDelete?.name}".</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Yes, delete product</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
        </>
    );
};

const UploadProductForm = ({ store, categories, onUploadSuccess, onCancel }) => {
    const [productName, setProductName] = useState('');
    const [description, setDescription] = useState('');
    const [mainCategories, setMainCategories] = useState([]);
    const [subCategories, setSubCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedSubCategory, setSelectedSubCategory] = useState('');
    const [selectedLicense, setSelectedLicense] = useState('');
    const [technicalFields, setTechnicalFields] = useState([]);
    const [attributes, setAttributes] = useState({});
    const [price, setPrice] = useState(0);
    const [isFree, setIsFree] = useState(false);
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState([]);
    const [imageFiles, setImageFiles] = useState([]);
    const [productFiles, setProductFiles] = useState([]);
    const [error, setError] = useState(null);
    const [formLoading, setFormLoading] = useState(false);

    useEffect(() => {
        setMainCategories(categories.filter(cat => !cat.parent));
    }, [categories]);

    const handleTagKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const newTag = tagInput.trim();
            if (newTag && !tags.includes(newTag)) { setTags([...tags, newTag]); }
            setTagInput('');
        }
    };
    const removeTag = (tagToRemove) => setTags(tags.filter(tag => tag !== tagToRemove));

    const handleCategoryChange = (categoryId) => {
        setSelectedCategory(categoryId);
        setSelectedSubCategory('');
        setTechnicalFields([]);
        const children = categories.filter(cat => cat.parent === categoryId);
        setSubCategories(children);
    };
    
    const handleSubCategoryChange = async (subCategoryId) => {
        setSelectedSubCategory(subCategoryId);
        const selectedSubCat = categories.find(c => c._id === subCategoryId);
        if (selectedSubCat) {
            try {
                const response = await api.get(`/categories/${selectedSubCat.slug}/filters`);
                setTechnicalFields(response.data);
            } catch (err) { console.error("Failed to fetch filters", err); }
        }
    };

    const handleAttributeChange = (fieldName, value) => {
        setAttributes(prev => ({ ...prev, [fieldName]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);
        setError(null);
        try {
            const draftResponse = await api.post('/products', { name: productName, category: selectedCategory, storeId: store._id });
            const product = draftResponse.data;
            const uploadedImagePaths = [];
            for (const img of imageFiles) {
                const { data: urlData } = await api.post('/uploads/generate-url', { contextId: product._id, storeId: store._id, fileType: img.file.name.split('.').pop(), fileCategory: 'media',uploadContext: 'media', contentType: img.file.type });
                await fetch(urlData.uploadUrl, { method: 'PUT', body: img.file, headers: { 'Content-Type': img.file.type } });
                uploadedImagePaths.push(urlData.filePath);
            }
            const uploadedProductFiles = [];
            for (const pFile of productFiles) {
                const { data: urlData } = await api.post('/uploads/generate-url', { contextId: product._id, storeId: store._id, fileType: pFile.extension, fileCategory: 'files',uploadContext: 'files', contentType: pFile.fileObject.type });
                await fetch(urlData.uploadUrl, { method: 'PUT', body: pFile.fileObject, headers: { 'Content-Type': pFile.fileObject.type } });
                uploadedProductFiles.push({ fileName: pFile.name, filePath: urlData.filePath, fileSize: pFile.fileObject.size, version: pFile.version });
            }
            const finalProductData = {
                description, attributes, price: isFree ? 0 : price * 100, tags, license: selectedLicense, images: uploadedImagePaths, productFiles: uploadedProductFiles, isPublished: true, subCategory: selectedSubCategory || null,
            };
            await api.patch(`/products/${product._id}`, finalProductData);
            onUploadSuccess();
        } catch (err) {
            console.error("Submission Error:", err.response?.data || err);
            setError(err.response?.data?.message || 'An error occurred during submission.');
        } finally {
            setFormLoading(false);
        }
    };
    return (
        <Card>
            <CardHeader><CardTitle>Add New Product to "{store.name}"</CardTitle><CardDescription>Fill out the details to add a new asset.</CardDescription></CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-8">
                    <section className="space-y-4"><h3 className="text-lg font-semibold border-b pb-2">Basic Information</h3><div className="grid gap-2"><Label htmlFor="product-name">Product Name</Label><Input id="product-name" value={productName} onChange={(e) => setProductName(e.target.value)} required /></div><div className="grid gap-2"><Label htmlFor="description">Description</Label><Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} required /></div></section>
                    <section className="space-y-4"><h3 className="text-lg font-semibold border-b pb-2">Files & Media</h3><ImageUpload imageFiles={imageFiles} onFilesChange={setImageFiles} /><FileUpload productFiles={productFiles} onFilesChange={setProductFiles} /></section>
                    <section className="space-y-4"><h3 className="text-lg font-semibold border-b pb-2">Details & Category</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="grid gap-2"><Label>Main Category</Label><Select onValueChange={handleCategoryChange} required value={selectedCategory}><SelectTrigger><SelectValue placeholder="Select a main category..." /></SelectTrigger><SelectContent>{mainCategories.map(cat => (<SelectItem key={cat._id} value={cat._id}>{cat.name}</SelectItem>))}</SelectContent></Select></div>{subCategories.length > 0 && (<div className="grid gap-2"><Label>Sub-category</Label><Select onValueChange={handleSubCategoryChange} value={selectedSubCategory}><SelectTrigger><SelectValue placeholder="Select a sub-category..." /></SelectTrigger><SelectContent>{subCategories.map(cat => (<SelectItem key={cat._id} value={cat._id}>{cat.name}</SelectItem>))}</SelectContent></Select></div>)}</div>{technicalFields.length > 0 && (<div className="space-y-4 p-4 border rounded-md"><h4 className="font-medium">Technical Details</h4>{technicalFields.map(field => (<div key={field._id} className="grid grid-cols-2 items-center"><Label htmlFor={field.name}>{field.displayName}</Label>{field.type === 'Number' && <Input id={field.name} type="number" onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}{field.type === 'Text' && <Input id={field.name} type="text" onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}{field.type === 'Checkbox' && <Checkbox id={field.name} onCheckedChange={(checked) => handleAttributeChange(field.name, checked)} />}</div>))}</div>)}</section>
                    <section className="space-y-4"><h3 className="text-lg font-semibold border-b pb-2">Pricing & Discovery</h3><div className="grid gap-2"><Label htmlFor="tags">Tags</Label><Input id="tags" placeholder="Type a tag and press Enter..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} /><div className="flex flex-wrap gap-2 mt-2">{tags.map((tag, index) => (<div key={index} className="flex items-center bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm"><span>{tag}</span><button type="button" onClick={() => removeTag(tag)} className="ml-2 text-muted-foreground hover:text-foreground">&times;</button></div>))}</div></div><div className="grid gap-6 sm:grid-cols-2 items-start"><div><Label>Price</Label><RadioGroup defaultValue="paid" className="mt-2" onValueChange={val => setIsFree(val === 'free')}><div className="flex items-center space-x-2"><RadioGroupItem value="paid" id="paid" /><Label htmlFor="paid">Paid</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="free" id="free" /><Label htmlFor="free">Free</Label></div></RadioGroup></div>{!isFree && (<div><Label htmlFor="price-amount">Amount (USD)</Label><Input id="price-amount" type="number" step="0.01" placeholder="29.99" value={price} onChange={e => setPrice(parseFloat(e.target.value) || 0)} /></div>)}</div><div className="grid gap-2"><Label>License</Label><Select required value={selectedLicense} onValueChange={setSelectedLicense}><SelectTrigger><SelectValue placeholder="Select a license type..." /></SelectTrigger><SelectContent><SelectItem value="Standard">Standard License</SelectItem><SelectItem value="Extended">Extended Commercial License</SelectItem></SelectContent></Select></div></section>
                    {error && <p className="text-sm text-red-500 text-center">{error}</p>}
                    <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" size="lg" disabled={formLoading}>{formLoading ? 'Publishing...' : 'Publish Product'}</Button></div>
                </form>
            </CardContent>
        </Card>
    );
};
    
const StoreSettings = ({ store, onStoreUpdate }) => {
    const [name, setName] = useState(store.name);
    const [description, setDescription] = useState(store.description || '');
    const [bannerFile, setBannerFile] = useState(null);
    const [avatarFile, setAvatarFile] = useState(null);
    const [saving, setSaving] = useState(false);
    const handleSaveChanges = async (e) => {
        e.preventDefault(); setSaving(true);
        let bannerUrl = store.bannerUrl; let avatarUrl = store.avatarUrl;
        try {
            if (bannerFile) {
                const { data: urlData } = await api.post('/uploads/generate-url', { fileType: bannerFile.name.split('.').pop(), uploadType: 'storeBranding', storeId: store._id, contentType: bannerFile.type });
                await fetch(urlData.uploadUrl, { method: 'PUT', body: bannerFile, headers: { 'Content-Type': bannerFile.type } });
                bannerUrl = urlData.filePath;
            }
            if (avatarFile) {
                const { data: urlData } = await api.post('/uploads/generate-url', { fileType: avatarFile.name.split('.').pop(), uploadType: 'storeBranding', storeId: store._id, contentType: avatarFile.type });
                await fetch(urlData.uploadUrl, { method: 'PUT', body: avatarFile, headers: { 'Content-Type': avatarFile.type } });
                avatarUrl = urlData.filePath;
            }
            const response = await api.patch(`/stores/${store._id}`, { name, description, bannerUrl, avatarUrl });
            onStoreUpdate(response.data);
            alert('Store updated successfully!');
        } catch (error) {
            console.error('Failed to save changes', error);
            alert('Error: Could not save changes.');
        } finally { setSaving(false); }
    };
    return (
        <Card>
            <CardHeader><CardTitle>Settings for "{store.name}"</CardTitle><CardDescription>Update your store's public name, branding, and description.</CardDescription></CardHeader>
            <CardContent>
                <form onSubmit={handleSaveChanges} className="space-y-6">
                  <div className="space-y-2"><Label htmlFor="name">Store Name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
                  <div className="space-y-2"><Label>Store Banner</Label><Input type="file" onChange={(e) => setBannerFile(e.target.files[0])} /></div>
                  <div className="space-y-2"><Label>Store Avatar</Label><Input type="file" onChange={(e) => setAvatarFile(e.target.files[0])} /></div>
                  <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
                </form>
            </CardContent>
        </Card>
    );
};

// --- MAIN DASHBOARD PAGE COMPONENT ---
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
                const [storesRes, categoriesRes] = await Promise.all([api.get('/stores/mystores'), api.get('/categories/all')]);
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
                .catch(err => console.error(err))
                .finally(() => setLoadingProducts(false));
        }
    }, [selectedStore]);

    const handleProductDelete = (productId) => setProducts(products.filter(p => p._id !== productId));
    const handleStoreCreated = (newStore) => { setStores([...stores, newStore]); setSelectedStore(newStore); setShowCreateForm(false); };
    const handleStoreUpdate = (updatedStore) => { const updatedStores = stores.map(s => s._id === updatedStore._id ? updatedStore : s); setStores(updatedStores); setSelectedStore(updatedStore); };
    const handleUploadSuccess = () => {
        setLoadingProducts(true);
        api.get(`/products/mystore/${selectedStore._id}`)
            .then(res => setProducts(res.data))
            .catch(err => console.error(err))
            .finally(() => { setLoadingProducts(false); setView('list'); });
    };

    const renderContent = () => {
        if (showCreateForm) {
            return <CreateStoreForm onStoreCreated={handleStoreCreated} onCancel={() => setShowCreateForm(false)} />;
        }
        if (!selectedStore && !loading) {
            return (<Card className="text-center p-8"><CardHeader><CardTitle>Welcome!</CardTitle><CardDescription className="mt-2 mb-4">You don't have any stores yet. Create one to start selling.</CardDescription></CardHeader><CardContent><Button onClick={() => setShowCreateForm(true)}>Create Your First Store</Button></CardContent></Card>);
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
                    return <Card><CardHeader><CardTitle>Analytics for {selectedStore.name}</CardTitle></CardHeader></Card>;
                default: return null;
            }
        }
        return null;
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
                        {selectedStore && (<Button variant="outline" size="sm" asChild className="w-full"><Link href={`/store/${selectedStore.slug}`}><Eye className="mr-2 h-4 w-4" /> View Store</Link></Button>)}
                    </div>
                    <div className="flex flex-col space-y-2 mt-6">
                        <Button variant={activeTab === 'products' ? 'secondary' : 'ghost'} onClick={() => {setActiveTab('products'); setView('list');}} className="justify-start">Products</Button>
                        <Button variant={activeTab === 'store-settings' ? 'secondary' : 'ghost'} onClick={() => setActiveTab('store-settings')} className="justify-start">Store Settings</Button>
                        <Button variant={activeTab === 'analytics' ? 'secondary' : 'ghost'} onClick={() => setActiveTab('analytics')} className="justify-start">Analytics</Button>
                    </div>
                </div>
            </aside>
            <main className="md:col-span-4 p-8">{renderContent()}</main>
        </div>
    );
}