import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import Header from '@/components/Header'; // Using alias path
import Footer from '@/components/Footer'; // Using alias path

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'TechAeros Store',
  description: 'High-quality 3D assets and scripts',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} flex flex-col min-h-screen bg-background text-foreground`}>
        <AuthProvider>
          <Header />
          {/* <main className="flex-grow container mx-auto px-4 py-8"> */}
          <main>
            {children}
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}