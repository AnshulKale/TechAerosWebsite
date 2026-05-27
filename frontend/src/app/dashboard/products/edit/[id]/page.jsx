'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

// All the same shadcn UI and custom components from your Upload Page
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import RichTextEditor from '@/components/shared/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MultiSelect } from "@/components/ui/multi-select";
import ImageUpload from '@/components/shared/ImageUpload';
import FileUpload from '@/components/shared/FileUpload';
import { Trash2, Youtube, X } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { assetUrl } from '@/lib/assetUrl';

const getYouTubeId = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  return match ? match[1] : null;
};

export default function EditProductPage() {
  const [loading, setLoading]  = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [product, setProduct] = useState(null);

  // State for all form fields
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [allCategories, setAllCategories] = useState([]);
  const [mainCategories, setMainCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [selectedLicenseTier, setSelectedLicenseTier] = useState('standard');
  const [customLicenseText, setCustomLicenseText] = useState('');
  const [technicalFields, setTechnicalFields] = useState([]);
  const [attributes, setAttributes] = useState({});
  const [price, setPrice] = useState(0);
  const [isFree, setIsFree] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [imageFiles, setImageFiles] = useState([]); // For new uploads
  const [productFiles, setProductFiles] = useState([]); // For new uploads
  const [youtubeUrls, setYoutubeUrls] = useState([]);
  const [youtubeInput, setYoutubeInput] = useState('');
  const [existingImages, setExistingImages] = useState([]); // For existing images
  const [existingProductFiles, setExisitngProductFiles] = useState([]);
  const [selectedThumbnailUrl, setSelectedThumbnailUrl] = useState('');
  const [status, setStatus] = useState('Unpublished');
  const router = useRouter();
  const params = useParams();
  const { id: productId } = params;

  // Effect to fetch all necessary data on page load
  useEffect(() => {
    if (!productId) return;
    const fetchData = async () => {
      try {
        setLoading(true);
        const [catResponse, prodResponse] = await Promise.all([
          api.get('/categories'),
          api.get(`/products/${productId}/edit`)
        ]);
        const productData = prodResponse.data;
        console.log('Product data received on Edit Page:', productData);
        const allCats = catResponse.data;

        
        setAllCategories(allCats);
        setMainCategories(allCats.filter(cat => !cat.parent));
        
        const children = allCats.filter(cat => cat.parent === productData.category);
        setSubCategories(children);
        
        const categoryForFilters = productData.subCategory 
            ? allCats.find(c => c._id === productData.subCategory) 
            : allCats.find(c => c._id === productData.category);

        if (categoryForFilters) {
            const filterResponse = await api.get(`/categories/${categoryForFilters.slug}/filters`);
            setTechnicalFields(filterResponse.data);
        }

        setProduct(productData);
        setProductName(productData.name);
        setDescription(productData.description);
        const validImages = (productData.images || []).filter(Boolean);
        setExistingImages(validImages);
        setExisitngProductFiles(productData.productFiles || []);
        setSelectedThumbnailUrl(productData.thumbnailUrl || validImages[0] || '');
        setStatus(productData.status || 'Unpublished');
        setSelectedCategory(productData.category);
        setSelectedSubCategory(productData.subCategory || '');
        setTags(productData.tags || []);
        setIsFree(productData.price === 0);
        setPrice(productData.price > 0 ? productData.price / 100 : 0);
        // license is now an embedded object { tier, customText }.
        // Old products that stored an ObjectId string will have license?.tier === undefined,
        // so we fall back to 'standard'.
        setSelectedLicenseTier(productData.license?.tier || 'standard');
        setCustomLicenseText(productData.license?.customText || '');
        setAttributes(productData.attributes || {});
        setYoutubeUrls(productData.youtubeUrls || []);
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError("Could not load product data for editing.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [productId]);

  // Platform license tiers — hardcoded, no API call needed.
  const LICENSE_TIERS = [
    { key: 'standard',   name: 'Standard License',   description: 'Use in any number of your own Roblox games and projects, including monetised ones. No client work or resellable template use.' },
    { key: 'commercial', name: 'Commercial License',  description: 'Everything in Standard, plus the right to use the asset in games built for paying clients.' },
    { key: 'developer',  name: 'Developer License',   description: 'Everything in Commercial, plus the right to include the asset in sellable game templates or starter packs.' },
    { key: 'custom',     name: 'Custom License',      description: 'Write your own license terms. Buyers will see your text on their purchase receipt.' },
  ];

  // --- ALL HANDLER FUNCTIONS ARE NOW FILLED IN ---
  const handleAddYouTube = () => {
    const url = youtubeInput.trim();
    if (!url) return;
    if (!getYouTubeId(url)) {
      alert('Please enter a valid YouTube URL (e.g. https://www.youtube.com/watch?v=...)');
      return;
    }
    if (!youtubeUrls.includes(url)) setYoutubeUrls(prev => [...prev, url]);
    setYoutubeInput('');
  };

  const handleRemoveYouTube = (urlToRemove) => {
    setYoutubeUrls(prev => prev.filter(u => u !== urlToRemove));
  };

  const handleRemoveExistingImage = async (imagePathToRemove) => {
    try {
      // Call the new backend endpoint
      await api.delete(`/products/${productId}/images`, {
        data: { imagePath: imagePathToRemove } 
      });
      // Update the local state to remove the image instantly from the UI
      const remaining = existingImages.filter(img => img !== imagePathToRemove);
      setExistingImages(remaining);
      // If the deleted image was the cover, fall back to the next available image
      if (selectedThumbnailUrl === imagePathToRemove) {
        setSelectedThumbnailUrl(remaining[0] || '');
      }
    } catch (error) {
      console.error("Failed to delete image:", error);
      alert("Error: Could not delete image.");
    }
  };

  // Handler to remove an existing file from the list (UI only for now)
  const handleRemoveExistingFile = async (filePathToRemove) => {
    try {
      // Call the new backend endpoint
      const response = await api.delete(`/products/${productId}/files`, {
        data: { filePath: filePathToRemove } 
      });
      // Update the local state with the new list of files from the server
      setExistingProductFiles(response.data.updatedFiles);
    } catch (error) {
      console.error("Failed to delete file:", error);
      alert("Error: Could not delete file.");
    }

  };
  
  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const newTag = tagInput.trim().toLowerCase();
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleCategoryChange = async (categoryId) => {
    setSelectedCategory(categoryId);
    setSelectedSubCategory(''); // Reset sub-category
    setTechnicalFields([]); // Reset technical fields
    const children = allCategories.filter(cat => cat.parent === categoryId);
    setSubCategories(children);
    // If the selected main category has no children, fetch its filters
    if (children.length === 0) {
      const selectedCat = allCategories.find(c => c._id === categoryId);
      if (selectedCat) {
        try {
          const response = await api.get(`/categories/${selectedCat.slug}/filters`);
          setTechnicalFields(response.data);
        } catch (err) { console.error("Failed to fetch filters", err); }
      }
    }
  };
  
  const handleSubCategoryChange = async (subCategoryId) => {
    setSelectedSubCategory(subCategoryId);
    const selectedSubCat = allCategories.find(c => c._id === subCategoryId);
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
    setSaving(true);
    setError(null);
    try {
      // 1. Get the storeId from the loaded product data
      const storeId = typeof product.store === 'object' ? product.store._id : product.store;

      // 2. Upload any NEW images and merge them with existing ones
      const uploadedImagePaths = [...existingImages];
      for (const img of imageFiles) {
        const { data: urlData } = await api.post('/uploads/generate-url', {
          contextId: productId,
          storeId: storeId,
          fileType: img.file.name.split('.').pop(),
          fileCategory: 'media',
          uploadContext: 'media',
          contentType: img.file.type
        });
        await fetch(urlData.uploadUrl, { method: 'PUT', body: img.file, headers: { 'Content-Type': img.file.type } });
        uploadedImagePaths.push(urlData.publicUrl);
      }

      // 3. Upload any NEW product files and merge them with existing ones
      const uploadedProductFiles = [...existingProductFiles];
      for (const pFile of productFiles) {
        const { data: urlData } = await api.post('/uploads/generate-url', {
          contextId: productId,
          storeId: storeId,
          fileType: pFile.extension,
          fileCategory: 'files',
          uploadContext: 'files',
          contentType: pFile.fileObject.type
        });
        await fetch(urlData.uploadUrl, { method: 'PUT', body: pFile.fileObject, headers: { 'Content-Type': pFile.fileObject.type } });
        uploadedProductFiles.push({
          fileName: pFile.name,
          filePath: urlData.publicUrl,
          fileSize: pFile.fileObject.size,
          version: pFile.version
        });
      }

      // 4. Ensure we have a valid thumbnail URL (fallback to the first uploaded image if selectedThumbnailUrl is empty)
      const finalThumbnailUrl = selectedThumbnailUrl || (uploadedImagePaths.length > 0 ? uploadedImagePaths[0] : undefined);

      // 5. Submit the final payload including the updated files/images arrays
      const finalProductData = {
        name: productName,
        description,
        category: selectedCategory,
        subCategory: selectedSubCategory || null,
        attributes,
        price: isFree ? 0 : price * 100,
        tags,
        license: { tier: selectedLicenseTier, customText: selectedLicenseTier === 'custom' ? customLicenseText : '' },
        thumbnailUrl: finalThumbnailUrl,
        status,
        youtubeUrls,
        images: uploadedImagePaths,          // <-- This adds the images to the update
        productFiles: uploadedProductFiles,  // <-- This adds the files to the update
      };

      await api.patch(`/products/${productId}`, finalProductData);
      router.push('/dashboard');
    } catch (err) {
      console.error("Update Error:", err.response?.data || err);
      setError(err.response?.data?.message || 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };
  
  if (loading) return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
      <div className="rounded-xl border bg-card p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        {/* Basic info section */}
        <div className="space-y-4 border-t pt-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-40 w-full rounded-md" />
        </div>
        {/* Files section */}
        <div className="space-y-4 border-t pt-6">
          <Skeleton className="h-5 w-32" />
          <div className="grid grid-cols-3 gap-4">
            {[1,2,3].map(i => <Skeleton key={i} className="aspect-video rounded-md" />)}
          </div>
        </div>
        {/* Details section */}
        <div className="space-y-4 border-t pt-6">
          <Skeleton className="h-5 w-44" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-10 rounded-md" />
            <Skeleton className="h-10 rounded-md" />
          </div>
        </div>
        {/* Footer */}
        <div className="flex justify-between items-center border-t pt-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-11 w-36 rounded-md" />
        </div>
      </div>
    </div>
  );
  if (error) return <div className="container mx-auto px-4 py-8 text-destructive">Error: {error}</div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-2xl">Edit Product</CardTitle>
            <CardDescription>Now editing: <span className="font-semibold">{product?.name}</span></CardDescription>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <Badge variant={status === 'Published' ? 'default' : 'secondary'}>
              {status === 'Published' ? 'Published' : 'Draft'}
            </Badge>
            <Switch
              id="publish-toggle"
              checked={status === 'Published'}
              onCheckedChange={(checked) => setStatus(checked ? 'Published' : 'Unpublished')}
            />
          </div>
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
                <Label>Description</Label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Describe your product — what's included, how to use it, compatible software, etc."
                />
              </div>
            </section>
            
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Files & Media</h3>
              
              {/* Existing images — click to set as cover, hover to delete */}
              {existingImages.length > 0 && (
                <div>
                  <Label>Current Images</Label>
                  <p className="text-sm text-muted-foreground mt-1 mb-2">Click an image to set it as the cover.</p>
                  <div className="mt-2 grid grid-cols-3 gap-4">
                    {existingImages.map((imgPath) => (
                      <div
                        key={imgPath}
                        onClick={() => setSelectedThumbnailUrl(imgPath)}
                        className={`relative group cursor-pointer rounded-md overflow-hidden border-2 transition-all ${
                          selectedThumbnailUrl === imgPath
                            ? 'border-primary ring-2 ring-primary ring-offset-1'
                            : 'border-border'
                        }`}
                      >
                        <img
                          src={assetUrl(imgPath)}
                          alt="Existing product image"
                          className="w-full aspect-video object-cover"
                        />
                        {selectedThumbnailUrl === imgPath && (
                          <div className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded font-medium pointer-events-none select-none">
                            Cover
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleRemoveExistingImage(imgPath); }}
                          className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              
              {/* YouTube Videos */}
              <div className="space-y-2">
                <Label>YouTube Videos <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <p className="text-sm text-muted-foreground">Videos appear first in the product gallery.</p>
                <div className="flex gap-2">
                  <Input
                    value={youtubeInput}
                    onChange={(e) => setYoutubeInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddYouTube(); } }}
                  />
                  <Button type="button" variant="outline" onClick={handleAddYouTube} className="flex-shrink-0">Add</Button>
                </div>
                {youtubeUrls.length > 0 && (
                  <ul className="space-y-1.5 mt-1">
                    {youtubeUrls.map((url, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm bg-muted rounded-md px-3 py-2">
                        <Youtube className="h-4 w-4 text-red-500 flex-shrink-0" />
                        <span className="truncate flex-1 text-muted-foreground">{url}</span>
                        <button type="button" onClick={() => handleRemoveYouTube(url)} className="text-muted-foreground hover:text-destructive transition-colors">
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Your existing upload components for adding *new* images */}
              <ImageUpload imageFiles={imageFiles} onFilesChange={setImageFiles} />
              <FileUpload
                existingFiles={existingProductFiles} 
                onRemoveExisting={handleRemoveExistingFile}
                productFiles={productFiles} 
                onFilesChange={setProductFiles} 
              />
            </section>
            
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Details & Category</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2"><Label>Main Category</Label><Select onValueChange={handleCategoryChange} required value={selectedCategory}><SelectTrigger><SelectValue placeholder="Select a main category..." /></SelectTrigger><SelectContent>{mainCategories.map(cat => (<SelectItem key={cat._id} value={cat._id}>{cat.name}</SelectItem>))}</SelectContent></Select></div>
                {subCategories.length > 0 && (
                  <div className="grid gap-2"><Label>Sub-category</Label><Select onValueChange={handleSubCategoryChange} value={selectedSubCategory}><SelectTrigger><SelectValue placeholder="Select a sub-category..." /></SelectTrigger><SelectContent>{subCategories.map(cat => (<SelectItem key={cat._id} value={cat._id}>{cat.name}</SelectItem>))}</SelectContent></Select></div>
                )}
              </div>
              {technicalFields.length > 0 && (
                <div className="space-y-4 p-4 border rounded-md">
                  <h4 className="font-medium">Technical Details</h4>
                  {technicalFields.map(field => (
                    <div key={field._id || field.name} className="grid grid-cols-2 items-center gap-4">
                      <Label htmlFor={field.name}>{field.displayName}</Label>
                      {field.type === 'Number' && (
                        <Input id={field.name} type="number" value={attributes[field.name] ?? ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />
                      )}
                      {field.type === 'Text' && (
                        <Input id={field.name} type="text" value={attributes[field.name] ?? ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />
                      )}
                      {field.type === 'Textarea' && (
                        <Textarea id={field.name} value={attributes[field.name] ?? ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />
                      )}
                      {(field.type === 'Boolean' || field.type === 'Checkbox') && (
                        <Checkbox id={field.name} checked={!!attributes[field.name]} onCheckedChange={(checked) => handleAttributeChange(field.name, checked)} />
                      )}
                      {field.type === 'Select' && (
                        <Select value={attributes[field.name] ?? ''} onValueChange={(val) => handleAttributeChange(field.name, val)}>
                          <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                          <SelectContent>
                            {(field.options || []).map(opt => (
                              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {field.type === 'Multi-select' && (
                        <MultiSelect
                          options={field.options || []}
                          selected={Array.isArray(attributes[field.name]) ? attributes[field.name] : []}
                          onChange={(vals) => handleAttributeChange(field.name, vals)}
                          placeholder="Select all that apply..."
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
            
            <section className="space-y-4">
               <h3 className="text-lg font-semibold border-b pb-2">Pricing & Discovery</h3>
               <div className="grid gap-2"><Label htmlFor="tags">Tags</Label><Input id="tags" placeholder="Type a tag and press Enter..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} /><div className="flex flex-wrap gap-2 mt-2">{tags.map((tag, index) => (<div key={index} className="flex items-center bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm"><span>{tag}</span><button type="button" onClick={() => removeTag(tag)} className="ml-2 text-muted-foreground hover:text-foreground">&times;</button></div>))}</div></div>
               <div className="grid gap-6 sm:grid-cols-2 items-start"><div><Label>Price</Label><RadioGroup value={isFree ? 'free' : 'paid'} className="mt-2" onValueChange={val => setIsFree(val === 'free')}><div className="flex items-center space-x-2"><RadioGroupItem value="paid" id="paid" /><Label htmlFor="paid">Paid</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="free" id="free" /><Label htmlFor="free">Free</Label></div></RadioGroup></div>{!isFree && (<div><Label htmlFor="price-amount">Amount (USD)</Label><Input id="price-amount" type="number" step="0.01" placeholder="29.99" value={price} onChange={e => setPrice(parseFloat(e.target.value) || 0)} /></div>)}</div>
               <div className="space-y-2">
                 <div className="flex items-center justify-between">
                   <Label>License</Label>
                   <a href="/license" target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">View license details →</a>
                 </div>
                 <Select value={selectedLicenseTier} onValueChange={setSelectedLicenseTier}>
                   <SelectTrigger><SelectValue placeholder="Select a license..." /></SelectTrigger>
                   <SelectContent>
                     {LICENSE_TIERS.map(tier => (
                       <SelectItem key={tier.key} value={tier.key}>{tier.name}</SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
                 {/* Description of the selected tier */}
                 {selectedLicenseTier && (() => {
                   const tier = LICENSE_TIERS.find(t => t.key === selectedLicenseTier);
                   return tier && tier.key !== 'custom' ? (
                     <div className="rounded-md border p-3 text-sm text-muted-foreground">
                       <p>{tier.description}</p>
                     </div>
                   ) : null;
                 })()}
                 {/* Custom license textarea */}
                 {selectedLicenseTier === 'custom' && (
                   <div className="space-y-2">
                     <p className="text-sm text-muted-foreground">
                       Write your own license terms below. This text will be attached to every purchase of this product so buyers always have a record of what they agreed to.
                     </p>
                     <Textarea
                       placeholder="e.g. You may use this asset in any Roblox game you own. Redistribution of the raw files is not permitted..."
                       value={customLicenseText}
                       onChange={(e) => setCustomLicenseText(e.target.value)}
                       rows={6}
                       className="font-mono text-sm"
                     />
                   </div>
                 )}
               </div>
            </section>
            
            {error && <p className="text-sm text-red-500 text-center">{error}</p>}
            <div className="flex items-center justify-between border-t pt-6">
              <div className="flex items-center gap-3">
                <Switch id="publish-toggle-bottom" checked={status === 'Published'} onCheckedChange={(checked) => setStatus(checked ? 'Published' : 'Unpublished')} />
                <Label htmlFor="publish-toggle-bottom" className="cursor-pointer text-sm text-muted-foreground">
                  {status === 'Published' ? 'Published — visible to buyers' : 'Draft — hidden from buyers'}
                </Label>
              </div>
              <Button type="submit" size="lg" disabled={saving}>
                {saving ? 'Saving...' : status === 'Published' ? 'Save & Publish' : 'Save Draft'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}