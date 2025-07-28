'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

// Shadcn UI Components & Custom Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import ImageUpload from '@/components/ImageUpload';
import FileUpload from '@/components/FileUpload';

export default function UploadPage() {
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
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
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories');
        setCategories(response.data);
      } catch (err) { console.error("Failed to fetch categories", err); }
    };
    fetchCategories();
  }, []);

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const newTag = tagInput.trim();
      if (newTag && !tags.includes(newTag)) { setTags([...tags, newTag]); }
      setTagInput('');
    }
  };
  const removeTag = (tagToRemove) => setTags(tags.filter(tag => tag !== tagToRemove));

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

    try {
        console.log("--- Starting Submission Process ---");
        // STEP 1: Create a draft product to get an ID
        const draftResponse = await api.post('/products', {
            name: productName,
            category: selectedCategory,
        });
        const product = draftResponse.data;
        console.log("✅ Draft product created:", product);

        // STEP 2: Upload images to R2
        const uploadedImagePaths = [];
        for (const img of imageFiles) {
            console.log("--- Preparing to upload IMAGE ---");
            console.log("File object to be uploaded:", img);
            console.log("Is it a valid File instance?", img.file instanceof File);
            console.log("File name:", img.file.name);
            console.log("File content type:", img.file.type);

            const { data: urlData } = await api.post('/uploads/generate-url', {
                fileType: img.file.name.split('.').pop(),
                productId: product._id,
                fileCategory: 'media',
                contentType: img.file.type,
            });
            
            console.log("📄 Received presigned URL data from backend:", urlData);
            console.log("URL to upload to:", urlData.uploadUrl);

            console.log("🚀 Attempting to PUT file to R2...");
            await fetch(urlData.uploadUrl, { method: 'PUT', body: img.file, headers: { 'Content-Type': img.file.type } });
            console.log("✔️ Image upload successful for:", img.file.name);

            uploadedImagePaths.push(urlData.filePath);
        }

        // STEP 2.5: Upload the main product files to R2
        const uploadedProductFiles = [];
        for (const pFile of productFiles) {
             console.log("--- Preparing to upload PRODUCT FILE ---");
            console.log("File object to be uploaded:", pFile);
            console.log("Is it a valid File instance?", pFile.fileObject instanceof File);
            console.log("File name:", pFile.name);
            console.log("File content type:", pFile.fileObject.type);

            const { data: urlData } = await api.post('/uploads/generate-url', {
                fileType: pFile.extension,
                productId: product._id,
                fileCategory: 'files',
                contentType: pFile.fileObject.type,
            });

            console.log("📄 Received presigned URL data from backend:", urlData);
            console.log("URL to upload to:", urlData.uploadUrl);

            await fetch(urlData.uploadUrl, {
                method: 'PUT',
                body: pFile.fileObject,
                headers: { 'Content-Type': pFile.fileObject.type },
            });
             console.log("✔️ Product file upload successful for:", pFile.name);

            uploadedProductFiles.push({
                fileName: pFile.name,
                filePath: urlData.filePath,
                fileSize: pFile.fileObject.size,
                version: pFile.version,
            });
        }
        
        // STEP 3: Update the product with all details
        console.log("Updating final product details...");
        const finalProductData = {
            description,
            attributes,
            price: isFree ? 0 : price * 100,
            tags,
            license: selectedLicense,
            images: uploadedImagePaths,
            productFiles: uploadedProductFiles,
            isPublished: true,
        };
        
        await api.patch(`/products/${product._id}`, finalProductData);
        console.log("✅ Product published successfully!");

        router.push('/dashboard');

    } catch (err) {
        console.error("Submission Error:", err.response?.data || err);
        setError(err.response?.data?.message || 'An error occurred during submission.');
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
            
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Files & Media</h3>
              <ImageUpload imageFiles={imageFiles} onFilesChange={setImageFiles} />
              <FileUpload productFiles={productFiles} onFilesChange={setProductFiles} />
            </section>
            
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
                      {field.type === 'Text' && <Input id={field.name} type="text" onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}
                      {field.type === 'Checkbox' && <Checkbox id={field.name} onCheckedChange={(checked) => handleAttributeChange(field.name, checked)} />}
                      {/* Add a case for 'Select' here too */}
                    </div>
                  ))}
                </div>
              )}
            </section>
            
            <section className="space-y-4">
               <h3 className="text-lg font-semibold border-b pb-2">Pricing & Discovery</h3>
               <div className="grid gap-2">
                 <Label htmlFor="tags">Tags</Label>
                 <Input id="tags" placeholder="Type a tag and press Enter..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} />
                 <div className="flex flex-wrap gap-2 mt-2">
                   {tags.map((tag, index) => (
                     <div key={index} className="flex items-center bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm">
                       <span>{tag}</span>
                       <button type="button" onClick={() => removeTag(tag)} className="ml-2 text-muted-foreground hover:text-foreground">&times;</button>
                     </div>
                   ))}
                 </div>
               </div>

               <div className="grid gap-6 sm:grid-cols-2 items-start">
                 <div>
                   <Label>Price</Label>
                    <RadioGroup defaultValue="paid" className="mt-2" onValueChange={val => setIsFree(val === 'free')}>
                      <div className="flex items-center space-x-2"><RadioGroupItem value="paid" id="paid" /><Label htmlFor="paid">Paid</Label></div>
                      <div className="flex items-center space-x-2"><RadioGroupItem value="free" id="free" /><Label htmlFor="free">Free</Label></div>
                    </RadioGroup>
                 </div>
                 {!isFree && (
                    <div className="grid gap-2">
                      <Label htmlFor="price-amount">Amount (USD)</Label>
                      <Input id="price-amount" type="number" step="0.01" placeholder="29.99" value={price} onChange={e => setPrice(parseFloat(e.target.value) || 0)} />
                    </div>
                 )}
               </div>

               <div className="grid gap-2">
                 <Label>License</Label>
                 <Select required value={selectedLicense} onValueChange={setSelectedLicense}>
                    <SelectTrigger><SelectValue placeholder="Select a license type..." /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Standard">Standard License</SelectItem>
                        <SelectItem value="Extended">Extended Commercial License</SelectItem>
                    </SelectContent>
                 </Select>
                 <p className="text-sm text-muted-foreground">
                    Choose the license for this product. <Link href="/licenses" className="underline">Learn more</Link>.
                 </p>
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