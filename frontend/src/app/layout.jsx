import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '../context/Providers'; // Import the new Providers component
import TopLoader from '@/components/TopLoader';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Toaster } from "@/components/ui/sonner";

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
          <TopLoader />
          <Header />
          <main className="flex-grow container mx-auto px-4 py-8">
            {children}
          </main>
          <Footer />
        </Providers>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}