'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Card, CardContent } from "@/components/ui/card";
import ProductForm from '@/components/product/ProductForm';

export default function EditProductClient({ initialData, initialCategories }) {
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const handleUpdate = async (formData, mediaData) => {
    setSaving(true);
    const storeId = typeof initialData.store === 'object' ? initialData.store._id : initialData.store;

    try {
      const uploadedImagePaths = [...mediaData.existingImages];
      const newThumbPaths = [];

      for (const img of mediaData.imageFiles) {
        const fd = new FormData();
        fd.append('file', img.file);
        fd.append('uploadType', 'product');
        fd.append('storeId', storeId);
        fd.append('contextId', initialData.id);

        const { data } = await api.post('/uploads/optimize-image', fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        uploadedImagePaths.push(data.mainUrl);
        newThumbPaths.push(data.thumbnailUrl);
      }

      const uploadedProductFiles = [...mediaData.existingProductFiles];
      for (const pFile of mediaData.productFiles) {
        const { data: urlData } = await api.post('/uploads/generate-url', {
          contextId: initialData.id,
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

      const finalThumbnailUrl = mediaData.selectedThumbnailUrl || 
        (newThumbPaths.length > 0 ? newThumbPaths[0] : (uploadedImagePaths.length > 0 ? uploadedImagePaths[0] : null));

      const finalPayload = {
        ...formData,
        images: uploadedImagePaths,
        productFiles: uploadedProductFiles,
        thumbnailUrl: finalThumbnailUrl
      };

      await api.patch(`/products/${initialData.id}`, finalPayload);
      toast.success("Product updated successfully!");
      router.push('/dashboard/products');
    } catch (err) {
      console.error(err);
      toast.error("Failed to update product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <ProductForm 
          initialData={initialData} 
          initialCategories={initialCategories}
          productId={initialData.id} 
          onSubmit={handleUpdate} 
          isSaving={saving} 
        />
      </CardContent>
    </Card>
  );
}