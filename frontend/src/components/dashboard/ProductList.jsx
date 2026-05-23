'use client';

import { useState} from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PlusCircle, MoreHorizontal, Eye, Edit, Trash2 } from 'lucide-react';
import { assetUrl } from '@/lib/assetUrl';


const ProductList = ({ store, products = [], loading, onProductDelete, onAddNewProduct }) => {
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [productToDelete, setProductToDelete] = useState(null);
    const openDeleteConfirm = (product) => { setProductToDelete(product); setIsAlertOpen(true); };
    const handleDelete = async () => {
        if (!productToDelete) return;
        try {
            await api.delete(`/products/${productToDelete._id}`);
            onProductDelete(productToDelete._id);
        } catch (error) { console.error('Failed to delete product:', error); } 
        finally { setIsAlertOpen(false); setProductToDelete(null); }
    };
    
    if (!loading && products.length === 0) {
        return (
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>My Products</CardTitle>
                        <CardDescription>Manage all assets for "{store.name}"</CardDescription>
                    </div>
                    <Button onClick={onAddNewProduct}><PlusCircle className="mr-2 h-4 w-4" /> Add New Product</Button>
                </CardHeader>
                <CardContent className="text-center py-12">
                    <p className="text-muted-foreground">You haven't uploaded any products to this store yet.</p>
                </CardContent>
            </Card>
        );
    }
    
    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>My Products</CardTitle>
                        <CardDescription>Manage all assets for "{store.name}"</CardDescription>
                    </div>
                    <Button onClick={onAddNewProduct}><PlusCircle className="mr-2 h-4 w-4" /> Add New Product</Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead className="w-[80px]">Image</TableHead><TableHead>Name</TableHead><TableHead>Status</TableHead><TableHead>Price</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {products.map(product => (
                                <TableRow key={product._id}>
                                    <TableCell><div className="w-16 h-16 bg-muted rounded-md overflow-hidden">{product.thumbnailUrl && (<img src={assetUrl(product.thumbnailUrl)} alt={product.name} className="w-full h-full object-cover" />)}</div></TableCell>
                                    <TableCell className="font-medium">{product.name}</TableCell>
                                    <TableCell>
                                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${product.status === 'Published' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                                        {product.status === 'Published' ? 'Published' : 'Draft'}
                                      </span>
                                    </TableCell>
                                    <TableCell>{product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}</TableCell>
                                    <TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem asChild><Link href={`/dashboard/products/edit/${product._id}`}><Edit className="mr-2 h-4 w-4" /> Edit</Link></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onClick={() => openDeleteConfirm(product)} className="text-red-600"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone. This will permanently delete the product "{productToDelete?.name}".</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Yes, delete product</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
        </>
    );
};

export default ProductList;