import { Twitter, Instagram, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 border-t border-gray-700 mt-16">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-xl font-bold text-white mb-2">TechAeros</h3>
            <p className="text-gray-400 mb-4">A short description about you or your brand here.</p>
            <Button>Join Now</Button>

          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 col-span-1 md:col-span-3 gap-8">
            <div>
              <h4 className="font-semibold mb-2">Column 1</h4>
              <ul className="space-y-2">
                <li><Link href="#" className="text-muted-foreground hover:text-primary">Link 1</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-primary">Link 2</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Column 2</h4>
               <ul className="space-y-2">
                <li><Link href="#" className="text-muted-foreground hover:text-primary">Link 3</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-primary">Link 4</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Socials</h4>
              <div className="flex space-x-4">
                <Link href="#"><Twitter className="h-6 w-6 text-muted-foreground hover:text-primary" /></Link>
                <Link href="#"><Instagram className="h-6 w-6 text-muted-foreground hover:text-primary" /></Link>
                <Link href="#"><Mail className="h-6 w-6 text-muted-foreground hover:text-primary" /></Link>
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