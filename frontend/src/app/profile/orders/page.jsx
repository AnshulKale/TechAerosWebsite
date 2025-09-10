'use client';

import { useState, useEffect } from 'react';
import { getMyOrders, getDownloadUrl } from '@/lib/api'; // Add getDownloadUrl
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download, Library, MoreHorizontal } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// New component for the download button and its logic
function DownloadManager({ orderId, productItem }) {
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async (file) => {
        setIsLoading(true);
        try {
            const { data } = await getDownloadUrl({
                orderId,
                productId: productItem.productId,
                filePath: file.filePath,
            });
            // Trigger browser download
            window.location.href = data.downloadUrl;
        } catch (error) {
            toast({ variant: "destructive", title: "Download Failed", description: "Could not generate a secure download link. Please try again." });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button disabled={isLoading}>
                    <Download className="h-4 w-4 mr-2" />
                    {isLoading ? 'Preparing...' : 'Download Files'}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                {productItem.productFiles.map((file, index) => (
                    <DropdownMenuItem key={index} onSelect={() => handleDownload(file)}>
                        {file.fileName}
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

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await getMyOrders();
        setOrders(data);
      } catch (error) {
        console.error("Failed to fetch orders:", error);
      } finally {
        setLoading(false);
      }
    };
    if (user) {
      fetchOrders();
    }
  }, [user]);

  if (loading) return <div>Loading your orders...</div>;

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center gap-2 mb-6">
        <Library className="h-8 w-8" />
        <h1 className="text-3xl font-bold">My Orders & Downloads</h1>
      </div>
      {orders.length === 0 ? (
        <p>You haven't purchased any products yet.</p>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order._id}>
              <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle className="text-lg">Order #{order._id.substring(0, 8)}</CardTitle>
                <Badge>{new Date(order.createdAt).toLocaleDateString()}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {order.products.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between p-2 rounded-md hover:bg-accent/50">
                    <div className="flex items-center gap-4">
                      <img src={item.thumbnailUrl} alt={item.name} className="w-16 h-16 object-cover rounded-md" />
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-sm text-muted-foreground">Price: ${(item.price / 100).toFixed(2)}</p>
                      </div>
                    </div>
                    {/* Use the new DownloadManager component */}
                    <DownloadManager orderId={order._id} productItem={item} />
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