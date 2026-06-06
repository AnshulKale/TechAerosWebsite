'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { toast } from 'sonner';
import { revalidatePages } from '@/lib/revalidate';
import { Card, CardContent } from "@/components/ui/card";
import ProductForm from '@/components/product/ProductForm';

export default function EditProductClient({ initialData, initialCategories }) {
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const handleUpdate = async (formData, mediaData) => {
    setSaving(true);
    const storeId = typeof initialData.store === 'object' ? initialData.store._id : initialData.store;

    if (!storeId) {
      toast.error('Store not found. Cannot save changes.');
      setSaving(false);
      return;
    }

    const toastId = toast.loading('Saving changes...');

    try {
      // 1. Upload any new images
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

      // 2. Upload any new product files
      const uploadedProductFiles = [...mediaData.existingProductFiles];
      for (const pFile of mediaData.productFiles) {
        const { data: urlData } = await api.post('/uploads/generate-url', {
          contextId: initialData.id,
          storeId,
          fileType: pFile.extension,
          fileCategory: 'files',
          uploadContext: 'files',
          contentType: pFile.fileObject.type
        });
        const uploadRes = await fetch(urlData.uploadUrl, {
          method: 'PUT',
          body: pFile.fileObject,
          headers: { 'Content-Type': pFile.fileObject.type }
        });
        if (!uploadRes.ok) throw new Error(`File upload failed for ${pFile.name}`);
        uploadedProductFiles.push({
          fileName: pFile.name,
          filePath: urlData.publicUrl,
          fileSize: pFile.fileObject.size,
          version: pFile.version
        });
      }

      // 3. Patch the product with all updated data
      const finalThumbnailUrl = mediaData.selectedThumbnailUrl ||
        (newThumbPaths.length > 0 ? newThumbPaths[0] : (uploadedImagePaths.length > 0 ? uploadedImagePaths[0] : null));

      const finalPayload = {
        ...formData,
        images: uploadedImagePaths,
        productFiles: uploadedProductFiles,
        thumbnailUrl: finalThumbnailUrl
      };

      await api.patch(`/products/${initialData.id}`, finalPayload);
      toast.success('Product updated successfully!', { id: toastId });
      revalidatePages(['/']); // purge home-page ISR cache (covers publish/unpublish too)
      router.push('/dashboard/products');
    } catch (err) {
      console.error('[EditProductClient] Update failed:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to update product.', { id: toastId });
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