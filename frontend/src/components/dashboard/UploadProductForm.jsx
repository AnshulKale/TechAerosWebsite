'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import RichTextEditor from '@/components/shared/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ImageUpload from '@/components/shared/ImageUpload';
import FileUpload from '@/components/shared/FileUpload';
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {  Tooltip, TooltipContent, TooltipTrigger, TooltipProvider} from "@/components/ui/tooltip"
import { Info, Youtube, X } from "lucide-react";
import { MultiSelect } from "@/components/ui/multi-select";

const getYouTubeId = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  return match ? match[1] : null;
};

const UploadProductForm = ({ store, categories, onUploadSuccess, onCancel }) => {
    const [productName, setProductName] = useState('');
    const [description, setDescription] = useState('');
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
    const [imageFiles, setImageFiles] = useState([]);
    const [thumbnailId, setThumbnailId] = useState(null);
    const [productFiles, setProductFiles] = useState([]);
    const [youtubeUrls, setYoutubeUrls] = useState([]);
    const [youtubeInput, setYoutubeInput] = useState('');
    const [error, setError] = useState(null);
    const [formLoading, setFormLoading] = useState(false);

    useEffect(() => {
        setMainCategories(categories.filter(cat => !cat.parent));
    }, [categories]);

    // Auto-select the first image as cover; re-selects if the chosen image is removed
    useEffect(() => {
        if (imageFiles.length === 0) { setThumbnailId(null); return; }
        if (!thumbnailId || !imageFiles.find(img => img.id === thumbnailId)) {
            setThumbnailId(imageFiles[0].id);
        }
    }, [imageFiles]);
    

    // Platform license tiers — hardcoded, no API call needed.
    const LICENSE_TIERS = [
        { key: 'standard',   name: 'Standard License',   description: 'Use in any number of your own Roblox games and projects, including monetised ones. No client work or resellable template use.' },
        { key: 'commercial', name: 'Commercial License',  description: 'Everything in Standard, plus the right to use the asset in games built for paying clients.' },
        { key: 'developer',  name: 'Developer License',   description: 'Everything in Commercial, plus the right to include the asset in sellable game templates or starter packs.' },
        { key: 'custom',     name: 'Custom License',      description: 'Write your own license terms. Buyers will see your text on their purchase receipt.' },
    ];

    // --- THIS IS THE NEW LOGIC ---
    useEffect(() => {
        // Find the specific attribute field for 'File Formats'
        const fileFormatsAttribute = technicalFields.find(
            (field) => field.displayName === 'File Formats'
        );

        if (fileFormatsAttribute) {
            // Create a unique, uppercase list of extensions from the uploaded files
            const extensions = [
                ...new Set(
                    productFiles.map((file) =>
                        file.extension.toUpperCase()
                    )
                ),
            ];

            // Automatically update the attributes state with a comma-separated string
            handleAttributeChange(fileFormatsAttribute.name, extensions.join(', '));
        }
    }, [productFiles, technicalFields]); // Reruns whenever files or fields change
    // --- END OF NEW LOGIC ---

    const handleAddYouTube = () => {
        const url = youtubeInput.trim();
        if (!url) return;
        if (!getYouTubeId(url)) {
            alert('Please enter a valid YouTube URL (e.g. https://www.youtube.com/watch?v=...)');
            return;
        }
        if (!youtubeUrls.includes(url)) {
            setYoutubeUrls(prev => [...prev, url]);
        }
        setYoutubeInput('');
    };

    const handleRemoveYouTube = (urlToRemove) => {
        setYoutubeUrls(prev => prev.filter(u => u !== urlToRemove));
    };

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
    
    useEffect(() => {
        if (selectedSubCategory) {
            const subCategory = subCategories.find(sub => sub._id === selectedSubCategory);
            if (subCategory && subCategory.applicableAttributes) {
                setTechnicalFields(subCategory.applicableAttributes);
            } else {
                setTechnicalFields([]);
            }
        } else {
            setTechnicalFields([]);
        }
    }, [selectedSubCategory, subCategories]);

    const handleAttributeChange = (fieldName, value) => {
        setAttributes(prev => ({ ...prev, [fieldName]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);
        setError(null);
        try {
            const licensePayload = { tier: selectedLicenseTier, customText: selectedLicenseTier === 'custom' ? customLicenseText : '' };
            const draftResponse = await api.post('/products', { name: productName, category: selectedCategory, storeId: store._id, license: licensePayload });
            const product = draftResponse.data;

            const uploadedImagePaths = [];
            const uploadedThumbPaths = [];
            for (const img of imageFiles) {
                // NEW: Use FormData to send the file directly to our optimization route
                const formData = new FormData();
                formData.append('file', img.file);
                formData.append('uploadType', 'product');
                formData.append('storeId', store._id);
                formData.append('contextId', product._id);

                const { data } = await api.post('/uploads/optimize-image', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                
                uploadedImagePaths.push(data.mainUrl);
                uploadedThumbPaths.push(data.thumbnailUrl);
            }

            

            const uploadedProductFiles = [];
            for (const pFile of productFiles) {
                const { data: urlData } = await api.post('/uploads/generate-url', { contextId: product._id, storeId: store._id, fileType: pFile.extension, fileCategory: 'files',uploadContext: 'files', contentType: pFile.fileObject.type });
                await fetch(urlData.uploadUrl, { method: 'PUT', body: pFile.fileObject, headers: { 'Content-Type': pFile.fileObject.type } });
                uploadedProductFiles.push({ fileName: pFile.name, filePath: urlData.publicUrl, fileSize: pFile.fileObject.size, version: pFile.version });
            }
            const thumbnailIndex = imageFiles.findIndex(img => img.id === thumbnailId);
            const resolvedThumbnailUrl = uploadedThumbPaths[thumbnailIndex] ?? uploadedThumbPaths[0] ?? null;

            const finalProductData = {
                description, attributes, price: isFree ? 0 : price * 100, tags, license: licensePayload, images: uploadedImagePaths, productFiles: uploadedProductFiles, status: 'Published', subCategory: selectedSubCategory || null, thumbnailUrl: resolvedThumbnailUrl, youtubeUrls,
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
                {/* Basic Information */}
                <section className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Basic Information</h3>
                    <div className="grid gap-2">
                    <Label htmlFor="product-name">Product Name</Label>
                    <Input
                        id="product-name"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        required
                    />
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
                    <ImageUpload imageFiles={imageFiles} onFilesChange={setImageFiles} selectedThumbnailId={thumbnailId} onThumbnailSelect={setThumbnailId} />

                    {/* YouTube Videos */}
                    <div className="space-y-2">
                        <Label>YouTube Videos <span className="text-muted-foreground font-normal">(optional)</span></Label>
                        <p className="text-xs text-muted-foreground">Videos appear first in the product gallery. Paste the full YouTube URL.</p>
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

                    <FileUpload productFiles={productFiles} onFilesChange={setProductFiles} />
                </section>
                <section className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Details & Category</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <Label>Main Category</Label>
                        <Select
                        onValueChange={handleCategoryChange}
                        required
                        value={selectedCategory}
                        >
                        <SelectTrigger>
                            <SelectValue placeholder="Select a main category..." />
                        </SelectTrigger>
                        <SelectContent>
                            {mainCategories.map((cat) => (
                            <SelectItem key={cat._id} value={cat._id}>
                                {cat.name}
                            </SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                    </div>
                    {subCategories.length > 0 && (
                        <div className="grid gap-2">
                        <Label>Sub-category</Label>
                        <Select
                            value={selectedSubCategory}
                            onValueChange={setSelectedSubCategory}
                            disabled={subCategories.length === 0}
                        >
                            <SelectTrigger>
                            <SelectValue placeholder="Select a sub-category..." />
                            </SelectTrigger>
                            <SelectContent>
                            {subCategories.map((cat) => (
                                <SelectItem key={cat._id} value={cat._id}>
                                {cat.name}
                                </SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        </div>
                    )}
                    </div>
                    {/* --- UPDATED TECHNICAL FIELDS LOGIC --- */}
                    {technicalFields.length > 0 && (
                    <div key="technical-fields-wrapper" className="space-y-4 p-4 border rounded-md">
                        <h4 className="font-medium">Technical Details</h4>
                        {technicalFields.map((field) => {
                            const isFileFormatsField = field.displayName === 'File Formats';
                            return (
                                <div key={field.name} className="grid grid-cols-2 items-center">
                                    <Label htmlFor={field.name}>{field.displayName}</Label>
                                    
                                    {isFileFormatsField ? (
                                        <Input
                                            id={field.name}
                                            value={attributes[field.name] || ''}
                                            readOnly
                                            className="bg-muted"
                                        />
                                    ) : (
                                        <>
                                            {field.type === "Number" && (
                                                <Input id={field.name} type="number" value={attributes[field.name] || ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />
                                            )}
                                            {field.type === "Text" && (
                                                <Input id={field.name} type="text" value={attributes[field.name] || ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />
                                            )}
                                            {field.type === "Textarea" && (
                                                <Textarea id={field.name} value={attributes[field.name] || ''} onChange={(e) => handleAttributeChange(field.name, e.target.value)} />
                                            )}
                                            {field.type === "Boolean" && (
                                                <Checkbox id={field.name} checked={attributes[field.name] || false} onCheckedChange={(checked) => handleAttributeChange(field.name, checked)} />
                                            )}
                                            {field.type === "Select" && (
                                                <Select value={attributes[field.name] || ''} onValueChange={(val) => handleAttributeChange(field.name, val)}>
                                                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                                                    <SelectContent>
                                                        {(field.options || []).map(opt => (
                                                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                            {field.type === "Multi-select" && (
                                                <MultiSelect
                                                    options={field.options || []}
                                                    selected={Array.isArray(attributes[field.name]) ? attributes[field.name] : []}
                                                    onChange={(vals) => handleAttributeChange(field.name, vals)}
                                                    placeholder="Select all that apply..."
                                                />
                                            )}
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    )}
                </section>
                <section className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Pricing & Discovery</h3>
                    <div className="grid gap-2">
                    <Label htmlFor="tags">Tags</Label>
                    <Input
                        id="tags"
                        placeholder="Type a tag and press Enter..."
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleTagKeyDown}
                    />
                    <div className="flex flex-wrap gap-2 mt-2">
                        {tags.map((tag, index) => (
                        <div
                            key={index}
                            className="flex items-center bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm"
                        >
                            <span>{tag}</span>
                            <button
                            type="button"
                            onClick={() => removeTag(tag)}
                            className="ml-2 text-muted-foreground hover:text-foreground"
                            >
                            &times;
                            </button>
                        </div>
                        ))}
                    </div>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 items-start">
                    <div>
                        <Label>Price</Label>
                        <RadioGroup
                        defaultValue="paid"
                        className="mt-2"
                        onValueChange={(val) => setIsFree(val === "free")}
                        >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="paid" id="paid" />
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
                        <Input
                            id="price-amount"
                            type="number"
                            step="0.01"
                            placeholder="29.99"
                            value={price}
                            onChange={(e) =>
                            setPrice(parseFloat(e.target.value) || 0)
                            }
                        />
                        </div>
                    )}
                    </div>
                    <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label>License</Label>
                        <a href="/license" target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">View license details →</a>
                    </div>
                    <Select onValueChange={setSelectedLicenseTier} value={selectedLicenseTier}>
                        <SelectTrigger>
                        <SelectValue placeholder="Select a license" />
                        </SelectTrigger>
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
                    {/* Custom license textarea — only shown when 'custom' is selected */}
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
                {error && (
                    <p className="text-sm text-red-500 text-center">{error}</p>
                )}
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={onCancel}>
                    Cancel
                    </Button>
                    <Button type="submit" size="lg" disabled={formLoading}>
                    {formLoading ? "Publishing..." : "Publish Product"}
                    </Button>
                </div>
                </form>
            </CardContent>
        </Card>
    );
};

export default UploadProductForm;