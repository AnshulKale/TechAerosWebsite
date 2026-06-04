'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from 'lucide-react';
import ProductForm from '@/components/product/ProductForm';

export default function UploadProductForm({ store, categories, onUploadSuccess, onCancel }) {
  const [saving, setSaving] = useState(false);

  // Map the raw categories from your products/page.jsx into the format the form expects
  const formattedCategories = categories.map(cat => ({
    id: cat._id,
    name: cat.name,
    slug: cat.slug,
    parent: cat.parent || null
  }));

  const handleCreate = async (formData, mediaData) => {
    if (!store || !store._id) {
      toast.error("Store not found. Cannot create product.");
      return;
    }

    setSaving(true);
    const toastId = toast.loading("Creating product and preparing uploads...");

    try {
      // 1. Create the base product
      const initialPayload = {
        ...formData,
        storeId: store._id,
        images: [],
        productFiles: [],
      };
      
      const createResponse = await api.post('/products', initialPayload);
      const newProductId = createResponse.data._id;

      toast.loading("Uploading media...", { id: toastId });

      // 2. Upload Images via new FormData route
      const uploadedImagePaths = [];
      const uploadedThumbPaths = [];

      for (const img of mediaData.imageFiles) {
        const fd = new FormData();
        fd.append('file', img.file);
        fd.append('uploadType', 'product');
        fd.append('storeId', store._id);
        fd.append('contextId', newProductId);

        const { data } = await api.post('/uploads/optimize-image', fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        uploadedImagePaths.push(data.mainUrl);
        uploadedThumbPaths.push(data.thumbnailUrl);
      }

      // 3. Upload Zip/Game Files via Pre-signed URLs
      const uploadedProductFiles = [];
      for (const pFile of mediaData.productFiles) {
        const { data: urlData } = await api.post('/uploads/generate-url', {
          contextId: newProductId,
          storeId: store._id,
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

      // 4. Update the Database with the final URLs
      const finalThumbnailUrl = uploadedThumbPaths.length > 0 ? uploadedThumbPaths[0] : (uploadedImagePaths.length > 0 ? uploadedImagePaths[0] : null);

      await api.patch(`/products/${newProductId}`, {
        images: uploadedImagePaths,
        productFiles: uploadedProductFiles,
        thumbnailUrl: finalThumbnailUrl
      });

      toast.success("Product published successfully!", { id: toastId });
      onUploadSuccess(); // Tells the parent page to switch back to 'list' view
      
    } catch (err) {
      console.error(err);
      toast.error("Failed to create product.", { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Go back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Upload New Product</h2>
          <p className="text-muted-foreground">Add a new digital asset to your store.</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <ProductForm 
            initialCategories={formattedCategories}
            onSubmit={handleCreate} 
            isSaving={saving} 
          />
        </CardContent>
      </Card>
    </div>
  );
}