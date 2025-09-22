'use client';

import { useState, useEffect } from 'react';
import { getMyOrders, getDownloadUrl } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download, Library, Image, ChevronDown, ShoppingBag } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

// Enhanced DownloadManager component
function DownloadManager({ orderId, productItem }) {
    const [isLoading, setIsLoading] = useState(false);
    const [downloadingFile, setDownloadingFile] = useState(null);
    const { toast } = useToast();

    const handleDownload = async (file) => {
        setIsLoading(true);
        setDownloadingFile(file.fileName);
        
        try {
            const { data } = await getDownloadUrl({
                orderId: orderId,
                productId: productItem.mongo_product_id,
                filePath: file.filePath,
            });
            
            // Create a temporary link and trigger download
            const link = document.createElement('a');
            link.href = data.downloadUrl;
            link.setAttribute('download', file.fileName || 'download');
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            toast({
                title: "Download Started",
                description: `${file.fileName} is being downloaded.`
            });
        } catch (error) {
            console.error('Download error:', error);
            toast({
                variant: "destructive",
                title: "Download Failed",
                description: error.response?.data?.message || "Could not generate a secure download link."
            });
        } finally {
            setIsLoading(false);
            setDownloadingFile(null);
        }
    };

    // Don't show download button if no files available
    if (!productItem.productFiles || productItem.productFiles.length === 0) {
        return (
            <Button disabled variant="outline">
                <Download className="h-4 w-4 mr-2" />
                No Files Available
            </Button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button disabled={isLoading} className="min-w-[140px]">
                    <Download className="h-4 w-4 mr-2" />
                    {isLoading ? 'Preparing...' : 'Download Files'}
                    <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
                {productItem.productFiles.map((file, index) => (
                    <DropdownMenuItem 
                        key={`${file.filePath}-${index}`} 
                        onSelect={() => handleDownload(file)}
                        disabled={isLoading}
                        className="cursor-pointer"
                    >
                        <Download className="h-4 w-4 mr-2" />
                        <span className="truncate">
                            {downloadingFile === file.fileName ? 'Downloading...' : file.fileName}
                        </span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function MyOrdersPage() {
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (user) {
            const fetchOrders = async () => {
                try {
                    setError(null);
                    const { data } = await getMyOrders();
                    console.log('Fetched orders:', data); // Debug log
                    setOrders(data);
                } catch (error) {
                    console.error("Failed to fetch orders:", error);
                    setError("Failed to load your orders. Please try again later.");
                } finally {
                    setLoading(false);
                }
            };
            fetchOrders();
        } else {
            setLoading(false);
        }
    }, [user]);

    if (loading) {
        return (
            <div className="container mx-auto py-8">
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                        <p>Loading your orders...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto py-8">
                <Card className="text-center p-8">
                    <p className="text-destructive font-semibold">{error}</p>
                    <Button onClick={() => window.location.reload()} className="mt-4">
                        Try Again
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8">
            <div className="flex items-center gap-2 mb-6">
                <Library className="h-8 w-8" />
                <h1 className="text-3xl font-bold">My Orders & Downloads</h1>
            </div>

            {orders.length === 0 ? (
                <Card className="text-center p-8">
                    <div className="mb-4">
                        <Library className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                        <p className="text-xl font-semibold mb-2">No orders found</p>
                        <p className="text-muted-foreground">You haven't purchased any products yet.</p>
                    </div>
                    <Button asChild className="mt-4">
                        <Link href="/products">Browse Products</Link>
                    </Button>
                </Card>
            ) : (
                <div className="space-y-6">
                    {orders.map((order) => (
                        <Card key={order.id}>
                            <CardHeader className="flex flex-row justify-between items-center">
                                <div>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <ShoppingBag className="h-5 w-5" />
                                        Purchase on {new Date(order.created_at).toLocaleDateString('en-US', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric'
                                        })}
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Total: ${parseFloat(order.total_price).toFixed(2)} • {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                                    </p>
                                </div>
                                <Badge variant="secondary">
                                    {new Date(order.created_at).toLocaleDateString()}
                                </Badge>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {order.items.map((item, itemIndex) => (
                                    <div key={`${item.mongo_product_id}-${itemIndex}`} 
                                         className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-md hover:bg-accent/50 border">
                                        <div className="flex items-center gap-4 mb-4 sm:mb-0 flex-1">
                                            {item.thumbnailUrl ? (
                                                <img 
                                                    src={`${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${item.thumbnailUrl}`} 
                                                    alt={item.name} 
                                                    className="w-16 h-16 object-cover rounded-md bg-muted flex-shrink-0" 
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                        e.target.nextElementSibling.style.display = 'flex';
                                                    }}
                                                />
                                            ) : null}
                                            <div className="w-16 h-16 rounded-md bg-muted flex items-center justify-center flex-shrink-0" 
                                                 style={{ display: item.thumbnailUrl ? 'none' : 'flex' }}>
                                                <Image className="h-8 w-8 text-muted-foreground" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold truncate">{item.name}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    Price: ${parseFloat(item.price).toFixed(2)}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Files: {item.productFiles?.length || 0} available
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex-shrink-0">
                                            <DownloadManager orderId={order.id} productItem={item} />
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}