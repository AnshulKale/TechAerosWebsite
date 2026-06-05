'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MultiSelect } from "@/components/ui/multi-select";
import RichTextEditor from '@/components/shared/RichTextEditor';
import ImageUpload from '@/components/shared/ImageUpload';
import FileUpload from '@/components/shared/FileUpload';
import { Trash2, Youtube, X, Asterisk  } from 'lucide-react';
import { assetUrl } from '@/lib/assetUrl';
import { toast } from 'sonner';

const getYouTubeId = (url) => {
    if(!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
    return match ? match[1] : null;
};

const LICENSE_TIERS = [
  { key: 'standard', name: 'Standard License', description: 'Use in any number of your own Roblox games and projects. No client work or resellable template use.' },
  { key: 'commercial', name: 'Commercial License', description: 'Everything in Standard, plus the right to use the asset in games built for paying clients.' },
  { key: 'developer', name: 'Developer License', description: 'Everything in Commercial, plus the right to include the asset in sellable game templates or starter packs.' },
  { key: 'custom', name: 'Custom License', description: 'Write your own license terms. Buyers will see your text on their purchase receipt.' },
];

export default function ProductForm({ initialData = null, initialCategories = [],  productId = null, onSubmit, isSaving })
{

    //* Basic Info
    const [productName, setProductName] = useState(initialData?.name || '');
    const [description, setDescription] = useState(initialData?.description || '');
    const [status, setStatus] = useState(initialData?.status || '');


    //* Categories & Attributes
    const [allCategories, setAllCategories] = useState(initialCategories);
    const [mainCategories, setMainCategories] = useState(initialCategories.filter(cat => !cat.parent));
    const [subCategories, setSubCategories] = useState(initialData?.category ? initialCategories.filter(cat => cat.parent === initialData.category) : []);
    const [selectedCategory, setSelectedCategory] = useState(initialData?.category || '');
    const [selectedSubCategory, setSelectedSubCategory] = useState(initialData?.subCategory || '');
    const [technicalFields, setTechnicalFields] = useState([]);
    const [attributes, setAttributes] = useState(initialData?.attributes || {});

    //* Pricing & Discovery
    const [isFree, setIsFree] = useState(initialData ? initialData.price === 0 : true);
    const [price, setPrice] = useState(initialData?.price > 0 ? initialData.price / 100 : '');
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState(initialData?.tags || []);
    const [selectedLicenseTier, setSelectedLicenseTier] = useState(initialData?.license?.tier || 'standard');
    const [customLicenseText, setCustomLicenseText] = useState(initialData?.license?.customText || '');

    //* Media and Files
    const [youtubeUrls, setYoutubeUrls] = useState(initialData?.youtubeUrls || []);
    const [youtubeInput, setYoutubeInput] = useState('');
    const [imageFiles, setImageFiles] = useState([]);
    const [productFiles, setProductFiles] = useState([]);

    //* Existing Media (Only for editing)
    const validInitialImages = (initialData?.images || []).filter(Boolean);
    const [existingImages, setExistingImages] = useState(validInitialImages);
    const [existingProductFiles, setExistingProductFiles] = useState(initialData?.productFiles || []);
    const [selectedThumbnailUrl, setSelectedThumbnailUrl] = useState(initialData?.thumbnailUrl || validInitialImages[0] || '');

    //* Fetch dynamic filters on user interaction
    useEffect(() => {
        if(initialData && allCategories.length > 0) {
            const categoryForFilters = initialData.subCategory
            ? allCategories.find(c => c.id === initialData.subCategory)
            : allCategories.find(c => c.id === initialData.category);

            if(categoryForFilters) {
                api.get(`/categories/${categoryForFilters.slug}/filters`)
                .then(res => {setTechnicalFields(res.data)})
                .catch(err => console.error(err));
            }
        }
    }, [initialData, allCategories]);

    //* Dropdown Select Handlers
    const handleCategoryChange = async (categoryId) => {
        setSelectedCategory(categoryId);
        setSelectedSubCategory('');
        setTechnicalFields([]);

        const children = allCategories.filter(cat => cat.parent === categoryId);
        setSubCategories(children);

        if (children.length === 0) {
            const selectedCat  = allCategories.find(c => c.id === categoryId);
            if(selectedCat) {
                try {
                    const res = await api.get(`/categories/${selectedCat.slug}/filters`);
                    setTechnicalFields(res.data);
                } catch (err) {
                    console.error("Failed to fetch filters", err); //! Should we put res.json() here for error log
                }
            }
        }
    };

    const handleSubCategoryChange = async (subCategoryId) => {
        setSelectedSubCategory(subCategoryId);
        const selectedSubCat = allCategories.find(c => c.id === subCategoryId);
        if(selectedSubCat) {
            try {
                const res = await api.get(`/categories/${selectedSubCat.slug}/filters`);
                setTechnicalFields(res.data);
            } catch (err) {
                console.error("Failed to fetch filters", err); //! Should we put res.json() here for error log
            }
        }
    };

    const handleAttributeChange = (fieldName, value) => {
        setAttributes(prev => ({...prev, [fieldName] : value}));
    };

    const handleAddYouTube = () => {
        const url = youtubeInput.trim();
        if(!url) return;
        if(!getYouTubeId(url)) {
            toast.error('Please enter a valid YouTube URL.');
            return;
        }
        if(!youtubeUrls.includes(url)) 
        {
            setYoutubeUrls(prev => [...prev, url]);
        }
        setYoutubeInput('');
    };

    const handleTagKeyDown = (e) => {
        if(e.key === 'Enter') {
            e.preventDefault();
            const newTag = tagInput.trim().toLowerCase();
            if(newTag && !tags.includes(newTag))
            {
                setTags([...tags, newTag]);
            } 
            setTagInput('');
        }
    };

    //* Instant Delete Handler
    const handleRemoveExistingImage = async (imagePathToRemove) => {
        if(!productId) return;
        try {
            await api.delete(`/products/${productId}/images`, {data: {imagePath: imagePathToRemove}});
            const remaining = existingImages.filter(img => img !== imagePathToRemove);
            setExistingImages(remaining);
            if(selectedThumbnailUrl === imagePathToRemove)
            {
                setSelectedThumbnailUrl(remaining[0] || '');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not delete image.');
        }
    };

    const handleRemoveExistingFile = async(filePathToRemove) => {
        if(!productId) return;
        try {
            const res = await api.delete(`/products/${productId}/files`, {data: {filePath: filePathToRemove}});
            setExistingProductFiles(res.data.updatedFiles);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not delete file.');
        }
    };

    //* Gather form elements and pass them  up to Parent wrapper
    const handleFormSubmit = (e) => {
        e.preventDefault();

        const formData = {
            name: productName,
            description,
            category: selectedCategory,
            subCategory: selectedSubCategory || null,
            attributes,
            price: isFree ? 0 : price * 100,
            tags,
            license: {
                tier: selectedLicenseTier,
                customText: selectedLicenseTier === 'custom' ? customLicenseText : ''
            },
            status,
            youtubeUrls,
        };

        const mediaData = {
            imageFiles,
            productFiles,
            existingImages,
            existingProductFiles,
            selectedThumbnailUrl
        };

        onSubmit(formData, mediaData);
    };

    return (
    <form onSubmit={handleFormSubmit} className="space-y-8">
      <section className="space-y-4">
        <h3 className="text-lg font-semibold border-b pb-2">Basic Information</h3>
        <div className="grid gap-2">
          <Label className="flex items-center gap-1">
            Product Name 
            <Asterisk className="w-3 h-3 text-red-500" strokeWidth={2} />
          </Label>
          <Input required id="product-name" value={productName} onChange={(e) => setProductName(e.target.value)} required />
        </div>
        <div className="grid gap-2">
          <Label className="flex items-center gap-1">
            Description 
            <Asterisk className="w-3 h-3 text-red-500" strokeWidth={2} />
          </Label>
          <RichTextEditor required value={description} onChange={setDescription} placeholder="Describe your product..." />
        </div>
      </section>
      
      <section className="space-y-4">
        <h3 className="text-lg font-semibold border-b pb-2">Files & Media</h3>
        {existingImages.length > 0 && (
          <div>
            <Label>Current Images</Label>
            <p className="text-sm text-muted-foreground mt-1 mb-2">Click an image to set it as the cover.</p>
            <div className="mt-2 grid grid-cols-3 gap-4">
              {existingImages.map((imgPath) => (
                <div
                  key={imgPath}
                  onClick={() => setSelectedThumbnailUrl(imgPath)}
                  className={`relative aspect-video group cursor-pointer rounded-md overflow-hidden border-2 transition-all ${
                    selectedThumbnailUrl === imgPath ? 'border-primary ring-2 ring-primary ring-offset-1' : 'border-border'
                  }`}
                >
                  <Image src={assetUrl(imgPath)} alt="Product" fill sizes="33vw" className="object-cover" />
                  {selectedThumbnailUrl === imgPath && (
                    <div className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded font-medium">Cover</div>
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
        
        <div className="space-y-2">
          <Label>YouTube Videos <span className="text-muted-foreground font-normal">(optional)</span></Label>
          <div className="flex gap-2">
            <Input
              value={youtubeInput}
              onChange={(e) => setYoutubeInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddYouTube(); } }}
            />
            <Button type="button" variant="outline" onClick={handleAddYouTube}>Add</Button>
          </div>
          {youtubeUrls.length > 0 && (
            <ul className="space-y-1.5 mt-1">
              {youtubeUrls.map((url, i) => (
                <li key={i} className="flex items-center gap-2 text-sm bg-muted rounded-md px-3 py-2">
                  <Youtube className="h-4 w-4 text-red-500 flex-shrink-0" />
                  <span className="truncate flex-1 text-muted-foreground">{url}</span>
                  <button type="button" onClick={() => setYoutubeUrls(prev => prev.filter(u => u !== url))} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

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
          <div className="grid gap-2">
            <Label className="flex items-center gap-1">
              Main Category 
              <Asterisk className="w-3 h-3 text-red-500" strokeWidth={2} />
            </Label>
            <Select onValueChange={handleCategoryChange} required value={selectedCategory}>
              <SelectTrigger><SelectValue placeholder="Select a main category..." /></SelectTrigger>
              <SelectContent>
                {mainCategories.map(cat => (<SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          {subCategories.length > 0 && (
            <div className="grid gap-2">
              <Label>Sub-category</Label>
              <Select onValueChange={handleSubCategoryChange} value={selectedSubCategory}>
                <SelectTrigger><SelectValue placeholder="Select a sub-category..." /></SelectTrigger>
                <SelectContent>
                  {subCategories.map(cat => (<SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        
        {technicalFields.length > 0 && (
          <div className="space-y-4 p-4 border rounded-md">
            <h4 className="font-medium">Technical Details</h4>
            {technicalFields.map(field => (
              <div key={field._id || field.name} className="grid grid-cols-2 items-center gap-4">
                <Label htmlFor={field.name}>{field.displayName}</Label>
                {field.type === 'Number' && <Input id={field.name} type="number" value={attributes[field.name] ?? ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}
                {field.type === 'Text' && <Input id={field.name} type="text" value={attributes[field.name] ?? ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}
                {field.type === 'Textarea' && <Textarea id={field.name} value={attributes[field.name] ?? ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />}
                {(field.type === 'Boolean' || field.type === 'Checkbox') && <Checkbox id={field.name} checked={!!attributes[field.name]} onCheckedChange={(checked) => handleAttributeChange(field.name, checked)} />}
                {field.type === 'Select' && (
                  <Select value={attributes[field.name] ?? ''} onValueChange={(val) => handleAttributeChange(field.name, val)}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      {(field.options || []).map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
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
          <div className="grid gap-2">
            <Label htmlFor="tags">Tags</Label>
            <Input id="tags" placeholder="Type a tag and press Enter..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} />
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map((tag, index) => (
                <div key={index} className="flex items-center bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm">
                  <span>{tag}</span>
                  <button type="button" onClick={() => setTags(tags.filter(t => t !== tag))} className="ml-2 text-muted-foreground hover:text-foreground">&times;</button>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 items-start">
            <div>
              <Label className="flex items-center gap-1">
                Price 
                <Asterisk className="w-3 h-3 text-red-500" strokeWidth={2} />
              </Label>
              <RadioGroup value={isFree ? 'free' : 'paid'} className="mt-2 w-fit" onValueChange={val => setIsFree(val === 'free')}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="paid" id="paid" className=""/>
                  <Label htmlFor="paid">Paid</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="free" id="free" />
                  <Label htmlFor="free">Free</Label>
                </div>
              </RadioGroup>
            </div>
            {!isFree && (
              <div>
                <Label htmlFor="price-amount">Amount (USD)</Label>
                <Input id="price-amount" type="number" step="0.01" placeholder="29.99" value={price} onChange={e => setPrice(parseFloat(e.target.value) || 0)} />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1">
                License 
                <Asterisk className="w-3 h-3 text-red-500" strokeWidth={2} />
              </Label>
              <a href="/license" target="_blank" className="text-xs text-primary hover:underline">View license details →</a>
            </div>
            <Select value={selectedLicenseTier} onValueChange={setSelectedLicenseTier}>
              <SelectTrigger><SelectValue placeholder="Select a license..." /></SelectTrigger>
              <SelectContent>
                {LICENSE_TIERS.map(tier => <SelectItem key={tier.key} value={tier.key}>{tier.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {selectedLicenseTier && selectedLicenseTier !== 'custom' && (
              <div className="rounded-md border p-3 text-sm text-muted-foreground">
                <p>{LICENSE_TIERS.find(t => t.key === selectedLicenseTier)?.description}</p>
              </div>
            )}
            {selectedLicenseTier === 'custom' && (
              <Textarea
                placeholder="Write your own license terms below..."
                value={customLicenseText}
                onChange={(e) => setCustomLicenseText(e.target.value)}
                rows={6}
                className="font-mono text-sm mt-2"
              />
            )}
          </div>
      </section>
      
      <div className="flex items-center justify-between border-t pt-6">
        <div className="flex items-center gap-3">
          <Switch id="publish-toggle-bottom" checked={status === 'Published'} onCheckedChange={(checked) => setStatus(checked ? 'Published' : 'Unpublished')} />
          <Label htmlFor="publish-toggle-bottom" className="cursor-pointer text-sm text-muted-foreground">
            {status === 'Published' ? 'Published' : 'Draft'}
          </Label>
        </div>
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? 'Saving...' : initialData ? 'Save Changes' : 'Create Product'}
        </Button>
      </div>
    </form>
  );
}
