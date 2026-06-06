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
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination"; // Import Pagination
import PayPalButtonsWrapper from "@/components/payment/PayPalButtonsWrapper";
import { assetUrl } from '@/lib/assetUrl';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';

const PAYPAL_OPTIONS = {
  "client-id": process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID,
  currency: "USD",
  intent: "capture",
};

// A small component to handle fetching its own image
const CartItemImage = ({ imagePath, alt }) => {
    const imageUrl = assetUrl(imagePath) || '/placeholder-image.svg';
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
        <Button variant="ghost" size="icon" onClick={() => onRemove(item.slug)} className="text-muted-foreground hover:text-destructive" aria-label={`Remove ${item.name} from cart`}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

function CartPageInner() {
  const { cartItems, removeFromCart, itemCount, cartTotal, clearCart } = useCart();
  const [suggestedProducts, setSuggestedProducts] = useState([]);
  
  // --- NEW: Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;

  // --- NEW: Pagination Logic ---
  const totalPages = Math.ceil(itemCount / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentCartItems = cartItems.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Fetch smart suggestions based on cart content
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (itemCount === 0) {
        setSuggestedProducts([]);
        return;
      }
      
      // FIXED: Use optional chaining and filter out undefined values
      const categorySlugs = [...new Set(
        cartItems
          .map(item => item.category?.slug)
          .filter(Boolean) // Remove undefined/null values
      )];
      
      const excludeIds = cartItems.map(item => item.slug);
      
      // Only fetch suggestions if we have valid category slugs
      if (categorySlugs.length === 0) {
        setSuggestedProducts([]);
        return;
      }
      
      try {
        const params = new URLSearchParams({
            categories: categorySlugs.join(','),
            exclude: excludeIds.join(','),
            limit: 12
        });
        const response = await api.get(`/products?${params.toString()}`);
        setSuggestedProducts(response.data.products);
      } catch (error) {
        console.error("Failed to fetch suggested products:", error);
      }
    };
    fetchSuggestions();
  }, [cartItems, itemCount]);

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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-start">
        
        <div className="lg:col-span-2 space-y-12">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>My Cart ({itemCount} Items)</CardTitle>
              {itemCount > 0 && <Button variant="outline" size="sm" onClick={clearCart}>Clear All</Button>}
            </CardHeader>
            <CardContent className="divide-y">
              {/* Display only the items for the current page */}
              {currentCartItems.map(item => (
                <CartItem key={item.slug} item={item} onRemove={removeFromCart} />
              ))}
            </CardContent>
            {/* --- NEW: Pagination for Cart Items --- */}
            {totalPages > 1 && (
              <CardFooter className="pt-6">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage - 1); }} />
                    </PaginationItem>
                    <PaginationItem>
                      <span className="px-4 text-sm">Page {currentPage} of {totalPages}</span>
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage + 1); }} />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </CardFooter>
            )}
          </Card>

          {/* {suggestedProducts.length > 0 && (
            <div>
              <ProductCarousel 
                categoryName="You Might Also Like" 
                products={suggestedProducts} 
              />
            </div>
          )} */}
        </div>

        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-24">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-muted-foreground">
                  {/* The total is still calculated from ALL items, not just the visible page */}
                  <span>Subtotal ({itemCount} items)</span>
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
                <PayPalButtonsWrapper />
              </CardFooter>
            </Card>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function CartPage() {
  return (
    <PayPalScriptProvider options={PAYPAL_OPTIONS}>
      <CartPageInner />
    </PayPalScriptProvider>
  );
}