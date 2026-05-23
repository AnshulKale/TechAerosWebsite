import { Space_Grotesk } from 'next/font/google';
import './globals.css';
import { Providers } from '../context/Providers';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Toaster } from "@/components/ui/sonner";
import NextTopLoader from "nextjs-toploader";

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

export const metadata = {
  title: 'TechAeros Store',
  description: 'High-quality 3D assets and scripts',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${spaceGrotesk.className} flex flex-col min-h-screen bg-background text-foreground`}>
        
        <Providers>
          
          <Header />
          <NextTopLoader color="#2abfffff" height={3} showSpinner={false} offset={64} />
          <main className="flex-grow">
            {children}
          </main>
          <Footer />
        </Providers>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}