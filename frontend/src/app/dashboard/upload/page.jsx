'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import ImageUpload from '@/components/ImageUpload';
import FileUpload from '@/components/FileUpload';
import Link from 'next/link';
import { Label } from "@/components/ui/label";

export default function UploadPage() {
  // State for all form fields
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [technicalFields, setTechnicalFields] = useState([]);
  const [attributes, setAttributes] = useState({});
  const [price, setPrice] = useState(0);
  const [isFree, setIsFree] = useState(false);
  const [tags, setTags] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Fetch categories when the page loads
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories');
        setCategories(response.data);
      } catch (err) {
        console.error("Failed to fetch categories", err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch filters when a category is selected
  const handleCategoryChange = async (categoryId) => {
    setSelectedCategory(categoryId);
    setAttributes({});
    try {
      const selectedCat = categories.find(c => c._id === categoryId);
      if (selectedCat) {
        const response = await api.get(`/categories/${selectedCat.slug}/filters`);
        setTechnicalFields(response.data);
      }
    } catch (err) {
      console.error("Failed to fetch filters", err);
      setTechnicalFields([]);
    }
  };

  const handleAttributeChange = (fieldName, value) => {
    setAttributes(prev => ({ ...prev, [fieldName]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // In a real app, you would first get pre-signed URLs,
    // upload the files to R2, then get their final URLs.
    // For now, we'll use placeholders.
    
    const finalProductData = {
      name: productName,
      description,
      category: selectedCategory,
      attributes,
      price: isFree ? 0 : price * 100,
      tags: tags.split(',').map(tag => tag.trim()).filter(tag => tag),
      license: 'Standard',
      coverImage: 'placeholders/cover_image.jpg',
      productFiles: [{ fileName: 'product.zip', filePath: 'placeholders/product.zip', fileSize: 12345 }],
    };

    try {
      await api.post('/products', finalProductData);
      router.push('/dashboard'); // Redirect on success
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please check your data.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Upload New Product</CardTitle>
          <CardDescription>Fill out the details below to add a new asset to your store.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* --- BASIC INFORMATION --- */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Basic Information</h3>
              <div className="grid gap-2">
                <Label htmlFor="product-name">Product Name</Label>
                <Input id="product-name" value={productName} onChange={(e) => setProductName(e.target.value)} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} required />
              </div>
            </section>
            
            {/* --- FILES & IMAGES --- */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Files & Media</h3>
              <ImageUpload />
              <FileUpload />
            </section>
            
            {/* --- CATEGORIZATION & DETAILS --- */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Details & Category</h3>
              <div className="grid gap-2">
                <Label>Category</Label>
                <Select onValueChange={handleCategoryChange} required value={selectedCategory}>
                  <SelectTrigger><SelectValue placeholder="Select a category..." /></SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat._id} value={cat._id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {selectedCategory && technicalFields.length > 0 && (
                <div className="space-y-4 p-4 border rounded-md">
                  <h4 className="font-medium">Technical Details</h4>
                  {technicalFields.map(field => (
                    <div key={field._id} className="grid grid-cols-2 items-center">
                      <Label htmlFor={field.name}>{field.displayName}</Label>
                      {field.type === 'Number' && <Input id={field.name} type="number" onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}
                      {field.type === 'Checkbox' && <Checkbox id={field.name} onCheckedChange={(checked) => handleAttributeChange(field.name, checked)} />}
                      {/* Add more field types here if needed */}
                    </div>
                  ))}
                </div>
              )}
            </section>
            
            {/* --- TAGS, PRICING & LICENSE --- */}
            <section className="space-y-4">
               <h3 className="text-lg font-semibold border-b pb-2">Pricing & Discovery</h3>
               <div className="grid gap-2">
                 <Label htmlFor="tags">Tags</Label>
                 <Input id="tags" placeholder="e.g. sci-fi, character, low-poly" value={tags} onChange={e => setTags(e.target.value)} />
                 <p className="text-sm text-muted-foreground">Comma-separated tags to help users find your product.</p>
               </div>
               
               <div className="grid gap-4 sm:grid-cols-2">
                 <div>
                   <Label>Price</Label>
                    <RadioGroup defaultValue="paid" className="mt-2" onValueChange={val => setIsFree(val === 'free')}>
                      <div className="flex items-center space-x-2"><RadioGroupItem value="paid" id="paid" /><Label htmlFor="paid">Paid</Label></div>
                      <div className="flex items-center space-x-2"><RadioGroupItem value="free" id="free" /><Label htmlFor="free">Free</Label></div>
                    </RadioGroup>
                 </div>
                 {!isFree && (
                    <div>
                      <Label htmlFor="price-amount">Amount (USD)</Label>
                      <Input id="price-amount" type="number" step="0.01" placeholder="29.99" value={price} onChange={e => setPrice(parseFloat(e.target.value) || 0)} />
                    </div>
                 )}
               </div>

               <div>
                 <Label>License</Label>
                 <div className="flex items-center space-x-2 mt-2">
                   <Checkbox id="license" required />
                   <label htmlFor="license" className="text-sm font-medium">I confirm this product adheres to the <Link href="/license" className="underline">Standard License</Link>.</label>
                 </div>
               </div>
            </section>
            
            {error && <p className="text-sm text-red-500 text-center">{error}</p>}

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? 'Publishing...' : 'Publish Product'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}