'use client';

import { useState, useRef } from 'react';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { assetUrl } from '@/lib/assetUrl';
import { toast } from 'sonner';

const StoreSettings = ({ store, onStoreUpdate }) => {
    const [name, setName] = useState(store.name);
    const [description, setDescription] = useState(store.description || '');

    // Avatar state
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(assetUrl(store.avatarUrl) || '');
    const avatarInputRef = useRef(null);

    // Banner state
    const [bannerFile, setBannerFile] = useState(null);
    const [bannerPreview, setBannerPreview] = useState(assetUrl(store.bannerUrl) || '');
    const bannerInputRef = useRef(null);

    const [saving, setSaving] = useState(false);

    const handleAvatarSelect = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            setAvatarFile(file);
            setAvatarPreview(URL.createObjectURL(file));
        }
    };

    const handleBannerSelect = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            setBannerFile(file);
            setBannerPreview(URL.createObjectURL(file));
        }
    };

    const handleSaveChanges = async (e) => {
        e.preventDefault();
        setSaving(true);
        let bannerUrl = store.bannerUrl;
        let avatarUrl = store.avatarUrl;
        const toastId = toast.loading('Saving store settings…');
        try {
            if (bannerFile) {
                const { data: urlData } = await api.post('/uploads/generate-url', {
                    fileType: bannerFile.name.split('.').pop(),
                    uploadType: 'storeBranding',
                    storeId: store._id,
                    contentType: bannerFile.type,
                });
                await fetch(urlData.uploadUrl, {
                    method: 'PUT',
                    body: bannerFile,
                    headers: { 'Content-Type': bannerFile.type },
                });
                bannerUrl = urlData.publicUrl;
            }
            if (avatarFile) {
                const { data: urlData } = await api.post('/uploads/generate-url', {
                    fileType: avatarFile.name.split('.').pop(),
                    uploadType: 'storeBranding',
                    storeId: store._id,
                    contentType: avatarFile.type,
                });
                await fetch(urlData.uploadUrl, {
                    method: 'PUT',
                    body: avatarFile,
                    headers: { 'Content-Type': avatarFile.type },
                });
                avatarUrl = urlData.publicUrl;
            }
            const response = await api.patch(`/stores/${store._id}`, { name, description, bannerUrl, avatarUrl });
            onStoreUpdate(response.data);
            setBannerFile(null);
            setAvatarFile(null);
            toast.success('Store settings saved!', { id: toastId });
        } catch (error) {
            console.error('Failed to save changes', error);
            toast.error('Could not save changes. Please try again.', { id: toastId });
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSaveChanges} className="space-y-6">

            {/* ── Banner ────────────────────────────────────────────────────── */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Store Banner</CardTitle>
                    <CardDescription>Recommended size: 1200 × 300 px. Shown at the top of your store page.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    {/* Preview */}
                    <div
                        className="relative w-full h-32 rounded-lg overflow-hidden bg-muted border border-dashed border-muted-foreground/30 cursor-pointer group"
                        onClick={() => bannerInputRef.current?.click()}
                    >
                        {bannerPreview ? (
                            <>
                                <img src={bannerPreview} alt="Store banner" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-sm font-medium">
                                    <ImagePlus className="h-4 w-4" />
                                    Change Banner
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2 text-sm">
                                <ImagePlus className="h-6 w-6" />
                                <span>Click to upload a banner image</span>
                            </div>
                        )}
                    </div>
                    <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerSelect} />
                    {bannerFile && (
                        <p className="text-xs text-muted-foreground">New file selected: <span className="font-medium">{bannerFile.name}</span></p>
                    )}
                </CardContent>
            </Card>

            {/* ── Avatar + Name ─────────────────────────────────────────────── */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Store Identity</CardTitle>
                    <CardDescription>Your store's avatar and public name.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    {/* Avatar picker */}
                    <div className="flex items-center gap-5">
                        <div className="relative group cursor-pointer shrink-0" onClick={() => avatarInputRef.current?.click()}>
                            <Avatar className="h-20 w-20 shadow-md ring-2 ring-muted-foreground/20">
                                <AvatarImage src={avatarPreview} alt={store.name} />
                                <AvatarFallback className="text-xl font-semibold">{store.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Camera className="h-5 w-5 text-white" />
                            </div>
                        </div>
                        <div className="space-y-1 min-w-0">
                            <p className="text-sm font-medium">Store Avatar</p>
                            <p className="text-xs text-muted-foreground">Square image, at least 200 × 200 px recommended.</p>
                            <Button type="button" variant="outline" size="sm" onClick={() => avatarInputRef.current?.click()}>
                                {avatarPreview ? 'Change Avatar' : 'Upload Avatar'}
                            </Button>
                            {avatarFile && (
                                <p className="text-xs text-muted-foreground mt-1">{avatarFile.name}</p>
                            )}
                        </div>
                        <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} />
                    </div>

                    <Separator />

                    {/* Store name */}
                    <div className="space-y-2">
                        <Label htmlFor="store-name">Store Name</Label>
                        <Input id="store-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="My Roblox Assets" />
                    </div>
                </CardContent>
            </Card>

            {/* ── Description ───────────────────────────────────────────────── */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">About Your Store</CardTitle>
                    <CardDescription>A short bio shown to buyers on your store page.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Tell buyers what kind of assets you create…"
                        className="min-h-[100px]"
                    />
                </CardContent>
            </Card>

            <div className="flex justify-end">
                <Button type="submit" disabled={saving} size="lg">
                    {saving ? 'Saving…' : 'Save Changes'}
                </Button>
            </div>
        </form>
    );
};

export default StoreSettings;
