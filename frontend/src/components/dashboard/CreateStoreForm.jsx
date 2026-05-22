'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CreateStoreForm = ({ onStoreCreated, onCancel }) => {
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleCreate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            // Slug is auto-generated from name on the backend — no need to ask for it.
            const response = await api.post('/stores', { name });
            onStoreCreated(response.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create store.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="w-full max-w-lg mt-6">
            <CardHeader>
                <CardTitle>Create a New Store</CardTitle>
                <CardDescription>Give your store a name. The URL will be generated automatically.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleCreate} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Store Name</Label>
                        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. My Roblox Assets" />
                    </div>
                    {error && <p className="text-sm text-red-500">{error}</p>}
                    <div className="flex gap-2">
                        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
                        <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Store'}</Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};

export default CreateStoreForm;
