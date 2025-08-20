'use client';

import { useState } from 'react';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";


const CreateStoreForm = ({ onStoreCreated, onCancel }) => {
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [loading, setLoading] = useState(false);
    const handleCreate = async (e) => {
        e.preventDefault(); setLoading(true);
        try {
            const response = await api.post('/stores', { name, slug });
            onStoreCreated(response.data);
        } catch (error) { console.error('Failed to create store:', error); } 
        finally { setLoading(false); }
    };
    return (
        <Card className="w-full max-w-lg mt-6">
            <CardHeader><CardTitle>Create a New Store</CardTitle><CardDescription>Give your new store a name and a unique URL.</CardDescription></CardHeader>
            <CardContent><form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2"><Label htmlFor="name">Store Name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div className="space-y-2"><Label htmlFor="slug">Store URL</Label><Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} required /></div>
                <div className="flex gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Store'}</Button></div>
            </form></CardContent>
        </Card>
    );
};

export default CreateStoreForm;