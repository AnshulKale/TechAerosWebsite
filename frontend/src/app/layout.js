import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import Header from '../components/Header'; // We will create this

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'TechAeros Store',
  description: 'High-quality 3D assets and scripts',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          <Header />
          <main style={{ paddingTop: '80px' }}> {/* Add padding to avoid content hiding under the fixed header */}
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}