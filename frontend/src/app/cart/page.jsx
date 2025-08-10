'use client';

import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

// A small component to handle fetching its own image
const CartItemImage = ({ imagePath, alt }) => {
    const [imageUrl, setImageUrl] = useState('/placeholder-image.png');

    useEffect(() => {
        if (imagePath) {
            api.post('/products/download-url', { filePath: imagePath })
                .then(res => setImageUrl(res.data.downloadUrl))
                .catch(err => console.error("Failed to fetch cart image", err));
        }
    }, [imagePath]);

    return <Image src={imageUrl} alt={alt} fill className="object-cover" />;
};

const CartItem = ({ item, onRemove }) => {
  return (
    <div className="flex items-start sm:items-center gap-4 py-4 flex-col sm:flex-row">
      <Link href={`/products/${item.slug}`} className="flex-shrink-0">
        <div className="relative h-24 w-24 sm:h-16 sm:w-16 bg-muted rounded-md overflow-hidden">
          <CartItemImage imagePath={item.images?.[0]} alt={item.name} />
        </div>
      </Link>
      <div className="flex-grow">
        <Link href={`/products/${item.slug}`} className="hover:underline">
          <h3 className="font-semibold">{item.name}</h3>
        </Link>
        <p className="text-sm text-muted-foreground">by {item.store?.owner?.name || 'Unknown Creator'}</p>
      </div>
      <div className="flex items-center gap-4 w-full sm:w-auto">
        <p className="font-semibold w-20 text-left sm:text-right">${(item.price / 100).toFixed(2)}</p>
        <Button variant="ghost" size="icon" onClick={() => onRemove(item._id)} className="text-muted-foreground hover:text-destructive">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default function CartPage() {
  const { cartItems, removeFromCart, itemCount, cartTotal, clearCart } = useCart();

  if (itemCount === 0) {
    return (
      <div className="container mx-auto text-center py-20">
        <h1 className="text-3xl font-bold">Your Cart is Empty</h1>
        <p className="text-muted-foreground mt-2">Looks like you haven't added anything to your cart yet.</p>
        <Button asChild className="mt-6">
          <Link href="/products">Start Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Your Shopping Cart</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-start">
        
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>My Cart ({itemCount} Items)</CardTitle>
              {itemCount > 0 && <Button variant="outline" size="sm" onClick={clearCart}>Clear All</Button>}
            </CardHeader>
            <CardContent className="divide-y">
              {cartItems.map(item => (
                <CartItem key={item._id} item={item} onRemove={removeFromCart} />
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-24"> {/* This makes the sidebar sticky */}
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>${(cartTotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Taxes & Fees</span>
                  <span>Calculated at checkout</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>${(cartTotal / 100).toFixed(2)}</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button size="lg" className="w-full">Proceed to Checkout</Button>
              </CardFooter>
            </Card>
          </div>
        </div>
        
      </div>
    </div>
  );
}
