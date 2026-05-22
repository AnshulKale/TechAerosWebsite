'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";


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
                bannerUrl = urlData.publicUrl;
            }
            if (avatarFile) {
                const { data: urlData } = await api.post('/uploads/generate-url', { fileType: avatarFile.name.split('.').pop(), uploadType: 'storeBranding', storeId: store._id, contentType: avatarFile.type });
                await fetch(urlData.uploadUrl, { method: 'PUT', body: avatarFile, headers: { 'Content-Type': avatarFile.type } });
                avatarUrl = urlData.publicUrl;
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

export default StoreSettings;