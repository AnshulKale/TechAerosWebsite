'use client';

import { useCart } from '@/context/CartContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, Zap, Eye, ShoppingBag, Star } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';

export default function ProductPurchaseCard({product}) {
    const {addToCart} = useCart();
    const router = useRouter();

    return (    
        <div className="lg:col-start-3 lg:row-start-1 lg:row-span-2">
            {/* ── Purchase panel — right col, spans both rows on desktop; second on mobile ── */}
            <div className="lg:sticky lg:top-24 space-y-4">

            {/* Product title + stats */}
            <div className="space-y-2">
            <h1 className="text-2xl lg:text-4xl font-bold">{product.name}</h1>
            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                {product.stats?.reviews > 0 ? (
                <div className="flex items-center gap-1">
                    {[1,2,3,4,5].map(i => (
                    <Star key={i} className={`w-4 h-4 ${i <= Math.round(product.stats.rating) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                    ))}
                    <span className="font-medium text-foreground ml-1">{product.stats.rating.toFixed(1)}</span>
                    <span>({product.stats.reviews} reviews)</span>
                </div>
                ) : (
                <span className="text-muted-foreground text-sm">No reviews yet</span>
                )}
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{product.stats?.viewCount || 0} views</span>
                <span className="flex items-center gap-1"><ShoppingBag className="w-3.5 h-3.5" />{product.stats?.sales || 0} sales</span>
            </div>
            </div>

            {/* Purchase card */}
            <Card>
            <CardContent className="pt-6 space-y-4">
                <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Price</p>
                <span className="font-bold text-3xl lg:text-4xl">
                    {product.price === 0 ? 'Free' : `$${(product.price / 100).toFixed(2)}`}
                </span>
                </div>
                <div className="flex flex-wrap gap-2">
                <Button size="lg" className="flex-1 min-w-[120px] gap-2" variant="default" onClick={() => { addToCart(product); router.push('/cart'); }}>
                    <Zap className="w-4 h-4" />Buy Now
                </Button>
                <Button size="lg" className="flex-1 min-w-[120px]" variant="outline" onClick={() => addToCart(product)}>
                    Add to Cart
                </Button>
                </div>

                {/* Included files */ }
                {product.productFiles?.length > 0 && (
                <div className="border-t pt-3 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Files Included</p>
                    {product.productFiles.map(file => (
                    <div key={file.filePath} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate">{file.fileName}</span>
                        <span className="ml-auto text-xs uppercase font-mono bg-muted px-1.5 py-0.5 rounded">{file.fileName.split('.').pop()}</span>
                    </div>
                    ))}
                </div>
                )}

                {/* License info */ }
                {product.license?.tier && (
                <div className="border-t pt-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">License</p>
                    {product.license.tier === 'custom' ? (
                    <>
                        <p className="text-sm font-medium">Custom License</p>
                        {product.license.customText ? (
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-4 whitespace-pre-wrap">
                            {product.license.customText}
                        </p>
                        ) : null}
                    </>
                    ) : (
                    <>
                        <a href="/license" target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-primary hover:underline">
                        {{
                            standard:   'Standard License',
                            commercial: 'Commercial License',
                            developer:  'Developer License',
                        }[product.license.tier] ?? 'Standard License'}
                        </a>
                        <p className="text-xs text-muted-foreground mt-0.5">
                        <a href="/license" target="_blank" rel="noopener noreferrer" className="hover:underline">
                            View full license terms →
                        </a>
                        </p>
                    </>
                    )}
                </div>
                )}
            </CardContent>
            </Card>

            {/* About the Creator */}
            <Card>
            <CardContent className="pt-6">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">About The Creator</p>
                <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={product.store?.owner?.avatarUrl} />
                    <AvatarFallback className="text-base">{product.store?.name?.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <p className="font-semibold truncate">{product.store?.name}</p>
                    <p className="text-sm text-muted-foreground truncate">by {product.store?.owner?.name}</p>
                    <Link href={`/store/${product.store?.slug}`} className="text-sm text-primary hover:underline mt-0.5 inline-block">
                    View Store →
                    </Link>
                </div>
                </div>
            </CardContent>
            </Card>

            </div>
        </div>
    );
}