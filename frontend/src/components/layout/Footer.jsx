import { Twitter, Instagram, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 border-t border-gray-700 mt-16">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className='flex flex-row items-center mb-2'>
              <img className='w-10 rounded-lg mr-3' src='/TechAerosLogo.webp'></img>
              <h3 className="text-xl font-bold text-white">TechAeros</h3>
            </div>
            <p className="text-gray-400 mb-4">The marketplace for game dev assets — 3D models, audio, GFX, VFX, animations and more. Built for Roblox creators and beyond.</p>
            <Button asChild><Link href="/dashboard">Start Selling</Link></Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 col-span-1 md:col-span-3 gap-8">
            <div>
              <h4 className="font-semibold mb-2 text-white">Marketplace</h4>
              <ul className="space-y-2">
                <li><Link href="/products" className="text-muted-foreground hover:text-primary">Browse All</Link></li>
                <li><Link href="/products?category=3d-models" className="text-muted-foreground hover:text-primary">3D Models</Link></li>
                <li><Link href="/products?category=audio" className="text-muted-foreground hover:text-primary">Audio</Link></li>
                <li><Link href="/purchases" className="text-muted-foreground hover:text-primary">My Purchases</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2 text-white">Creators</h4>
               <ul className="space-y-2">
                <li><Link href="/dashboard" className="text-muted-foreground hover:text-primary">Dashboard</Link></li>
                <li><Link href="/dashboard/products" className="text-muted-foreground hover:text-primary">My Products</Link></li>
                <li><Link href="/dashboard/analytics" className="text-muted-foreground hover:text-primary">Analytics</Link></li>
                <li><Link href="/dashboard/payouts" className="text-muted-foreground hover:text-primary">Payouts</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2 text-white">Follow Us</h4>
              <div className="flex space-x-4">
                <Link href="#"><Twitter className="h-6 w-6 text-muted-foreground hover:text-primary" /></Link>
                <Link href="#"><Instagram className="h-6 w-6 text-muted-foreground hover:text-primary" /></Link>
                <Link href="mailto:support@techaeros.com"><Mail className="h-6 w-6 text-muted-foreground hover:text-primary" /></Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Footer */}
      <div className="border-t border-gray-700">
        <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center text-sm text-gray-400">
          <p>&copy; {new Date().getFullYear()} TechAeros. All rights reserved.</p>
          <div className="flex space-x-4 mt-2 sm:mt-0">
            <Link href="/terms" className="hover:text-white">Terms & Conditions</Link>
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/license" className="hover:text-white">License</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}