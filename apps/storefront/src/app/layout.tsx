import type { Metadata } from 'next';
import { Cormorant, Montserrat } from 'next/font/google';
import './globals.css';
import { TenantConfigProvider } from './providers';
import { CartProvider } from '@/components/cart-context';
import { WishlistProvider } from '@/components/wishlist-context';
import { CartDrawer } from '@/components/CartDrawer';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

const cormorant = Cormorant({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-montserrat',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Zainab Jewellers - Timeless Luxury',
    template: '%s | Zainab Jewellers',
  },
  description: 'Discover exquisite handcrafted jewellery. Premium gold, diamond, and precious stone collections.',
  icons: {
    icon: '/zainab-logo.png',
    apple: '/zainab-logo.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'Zainab Jewellers',
    title: 'Zainab Jewellers - Timeless Luxury',
    description: 'Discover exquisite handcrafted jewellery. Premium gold, diamond, and precious stone collections.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${montserrat.variable}`}>
      <body className={montserrat.className}>
        <TenantConfigProvider>
          <CartProvider>
            <WishlistProvider>
              <div className="min-h-screen flex flex-col">
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
                <CartDrawer />
              </div>
            </WishlistProvider>
          </CartProvider>
        </TenantConfigProvider>
      </body>
    </html>
  );
}
