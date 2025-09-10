import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '../context/Providers';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Toaster } from "@/components/ui/sonner";
import NextTopLoader from "nextjs-toploader";

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'TechAeros Store',
  description: 'High-quality 3D assets and scripts',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} flex flex-col min-h-screen bg-background text-foreground`}>
        
        <Providers>
          
          <Header />
          <NextTopLoader color="#2abfffff" height={3} showSpinner={false} offset={64} />
          <main className="flex-grow container mx-auto px-4 py-8 pt-20">
            {children}
          </main>
          <Footer />
        </Providers>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}