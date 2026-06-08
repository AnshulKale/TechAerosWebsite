'use client';

import { useState} from 'react';
import Image from 'next/image';
import api from '@/lib/api';
import { toast } from 'sonner';
import { revalidatePages } from '@/lib/revalidate';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PlusCircle, MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { assetUrl } from '@/lib/assetUrl';


const ProductList = ({ store, products = [], loading, onProductDelete, onAddNewProduct }) => {
    const router = useRouter();
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [productToDelete, setProductToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const openDeleteConfirm = (product) => { setProductToDelete(product); setIsAlertOpen(true); };

    const handleDelete = async () => {
        if (!productToDelete) return;
        setIsDeleting(true);
        try {
            await api.delete(`/products/${productToDelete._id}`);
            onProductDelete(productToDelete._id);
            toast.success(`"${productToDelete.name}" has been deleted.`);
            revalidatePages(['/']); // purge home-page ISR cache immediately
        } catch (error) {
            const msg = error.response?.data?.message;
            // 409 = has sales — show the backend's specific message
            if (error.response?.status === 409) {
                toast.error(msg, { duration: 6000 });
            } else {
                toast.error(msg || 'Failed to delete product. Please try again.');
            }
        } finally {
            setIsDeleting(false);
            setIsAlertOpen(false);
            setProductToDelete(null);
        }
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
                                    <TableCell><div className="w-16 h-16 bg-muted rounded-md overflow-hidden">{product.thumbnailUrl && (<Image src={assetUrl(product.thumbnailUrl)} alt={product.name} width={64} height={64} className="w-full h-full object-cover" />)}</div></TableCell>
                                    <TableCell className="font-medium">{product.name}</TableCell>
                                    <TableCell>
                                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${product.status === 'Published' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                                        {product.status === 'Published' ? 'Published' : 'Draft'}
                                      </span>
                                    </TableCell>
                                    <TableCell>{product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}</TableCell>
                                    <TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Actions for ${product.name}`}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem onSelect={() => router.push(`/dashboard/products/edit/${product._id}`)}><Edit className="mr-2 h-4 w-4" /> Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onClick={() => openDeleteConfirm(product)} className="text-red-600"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete "{productToDelete?.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the product and all its files from storage.
                            This action cannot be undone. Products with existing sales cannot be deleted — unpublish them instead.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isDeleting ? 'Deleting…' : 'Yes, delete product'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default ProductList;
