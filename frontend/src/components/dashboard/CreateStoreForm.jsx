'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Store, ArrowRight } from 'lucide-react';

const CreateStoreForm = ({ onStoreCreated, onCancel }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Live slug preview derived from the name
    const slugPreview = name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-') || '';

    const handleCreate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            // Slug is auto-generated from name on the backend.
            const response = await api.post('/stores', { name, description });
            onStoreCreated(response.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create store.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-start justify-center min-h-[60vh] py-8">
            <Card className="w-full max-w-lg shadow-lg">
                <CardHeader className="text-center pb-4">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                        <Store className="h-7 w-7 text-primary" />
                    </div>
                    <CardTitle className="text-2xl">Create Your Store</CardTitle>
                    <CardDescription>
                        Set up your store in seconds. You can customise your banner and avatar from Store Settings after creation.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleCreate} className="space-y-5">
                        {/* Store Name */}
                        <div className="space-y-2">
                            <Label htmlFor="store-name">Store Name <span className="text-destructive">*</span></Label>
                            <Input
                                id="store-name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                placeholder="e.g. My Roblox Assets"
                                autoFocus
                            />
                            {slugPreview && (
                                <p className="text-xs text-muted-foreground">
                                    Your store URL will be: <span className="font-mono text-foreground">/store/{slugPreview}</span>
                                </p>
                            )}
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <Label htmlFor="store-desc">
                                Short Description <span className="text-muted-foreground font-normal">(optional)</span>
                            </Label>
                            <Textarea
                                id="store-desc"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Tell buyers what kind of assets you create…"
                                className="min-h-[80px] resize-none"
                            />
                        </div>

                        {error && (
                            <p className="text-sm text-destructive rounded-md bg-destructive/10 px-3 py-2">{error}</p>
                        )}

                        <div className="flex gap-2 pt-1">
                            {onCancel && (
                                <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">
                                    Cancel
                                </Button>
                            )}
                            <Button type="submit" disabled={loading} className="flex-1 gap-2">
                                {loading ? 'Creating…' : (
                                    <>Create Store <ArrowRight className="h-4 w-4" /></>
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};

export default CreateStoreForm;
