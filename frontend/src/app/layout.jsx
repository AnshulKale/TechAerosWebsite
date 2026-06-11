import { Space_Grotesk } from 'next/font/google';
import './globals.css';
import { Providers } from '../context/Providers';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ConditionalShell from '@/components/layout/ConditionalShell';
import { Toaster } from "@/components/ui/sonner";
import NextTopLoader from "nextjs-toploader";

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

const SITE_URL = 'https://techaeros.online';

// ─── Site-wide metadata ───────────────────────────────────────────────────────
// Individual pages override title/description via their own metadata export.
// The template ensures every page title reads "Page Name | TechAeros".
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TechAeros — Roblox & Game Dev Asset Marketplace',
    template: '%s | TechAeros',
  },
  description:
    'Buy and sell premium 3D models, audio, GFX, VFX, animations and scripts built for Roblox and game development. The marketplace made by creators, for creators.',
  keywords: [
    'roblox assets', 'roblox marketplace', 'roblox 3d models', 'roblox scripts',
    'roblox gfx', 'roblox vfx', 'roblox animations', 'roblox audio',
    'game dev assets', 'game development marketplace', 'buy roblox assets',
    'sell roblox assets', 'techaeros',
  ],
  authors: [{ name: 'TechAeros', url: SITE_URL }],
  creator: 'TechAeros',
  publisher: 'TechAeros',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'TechAeros',
    title: 'TechAeros — Roblox & Game Dev Asset Marketplace',
    description:
      'Buy and sell premium 3D models, audio, GFX, VFX, animations and scripts built for Roblox and game development.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'TechAeros Marketplace' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TechAeros — Roblox & Game Dev Asset Marketplace',
    description: 'Buy and sell premium Roblox and game dev assets.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
  },
};

// ─── Structured data (JSON-LD) ────────────────────────────────────────────────
// Organization tells Google who we are.
// WebSite with SearchAction enables the sitelinks search box that appears
// directly below the main search result — users can search TechAeros without
// leaving Google.
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'TechAeros',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
        width: 512,
        height: 512,
      },
      description:
        'TechAeros is a marketplace for buying and selling Roblox and game development assets including 3D models, audio, GFX, VFX, animations and scripts.',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'TechAeros',
      description: 'Roblox and game dev asset marketplace',
      publisher: { '@id': `${SITE_URL}/#organization` },
      // SearchAction makes the sitelinks search box appear in Google results.
      // When a user types in the Google search box, they're taken directly to
      // /products?search=<their query> on our site.
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/products?search={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${spaceGrotesk.className} flex flex-col min-h-screen bg-background text-foreground`}>
        <Providers>
          <NextTopLoader color="#2abfffff" height={3} showSpinner={false} offset={64} />
          <ConditionalShell header={<Header />} footer={<Footer />}>
            <main className="flex-grow">
              {children}
            </main>
          </ConditionalShell>
        </Providers>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
