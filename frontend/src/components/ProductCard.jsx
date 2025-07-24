import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function ProductCard({ product }) {
  // Create a URL-friendly slug from the product name
  const slug = product.name.toLowerCase().replace(/\s+/g, '-');

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="p-0">
        <Link href={`/products/${slug}`}>
          {/* Placeholder for the product image */}
          <div className="aspect-video w-full bg-gray-200 hover:bg-gray-300 transition-colors">
            {/* You would place an <Image> component here */}
          </div>
        </Link>
      </CardHeader>
      <CardContent className="p-4">
        <Link href={`/products/${slug}`}>
          <CardTitle className="text-lg font-semibold hover:underline">
            {product.name}
          </CardTitle>
        </Link>
      </CardContent>
      <CardFooter className="flex justify-between items-center p-4 pt-0">
        <p className="text-xl font-bold">${product.price}</p>
        <Button>Add to Cart</Button>
      </CardFooter>
    </Card>
  );
}