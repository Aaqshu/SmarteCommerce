'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import type { Product } from '@smartecommerce/shared/types';
import { fetchProducts } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';
import { DocumentPlaceholder } from '@/components/DocumentPlaceholder';
import { useWishlist } from '@/components/wishlist-context';

export default function WishlistPage() {
  const { ids } = useWishlist();
  const [catalog, setCatalog] = useState<Product[] | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchProducts().then((products) => {
      if (!mounted) return;
      setCatalog(products.length > 0 ? products : DEMO_PRODUCTS);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // While the catalog resolves, fall back to demo data only if the id lives there;
  // wait for the API otherwise so API-backed products don't briefly vanish.
  const source = catalog ?? (ids.every((id) => DEMO_PRODUCTS.some((p) => p.id === id)) ? DEMO_PRODUCTS : null);
  const products = source ? ids.map((id) => source.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)) : [];
  const loading = source === null && ids.length > 0;

  return (
    <div className="pb-24">
      <section className="border-b border-[var(--color-border)] bg-gradient-to-b from-[#FAF7F1] to-[var(--color-background)] dark:from-[#12100E] dark:to-[var(--color-background)]">
        <div className="container mx-auto px-4 py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[0.22em] text-[var(--color-muted)]">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-[var(--color-accent)]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">Wishlist</li>
            </ol>
          </nav>
          <p className="eyebrow">Your Favourites</p>
          <h1 className="mt-3 font-serif text-5xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-6xl">
            My Wishlist
          </h1>
          <p className="mt-4 max-w-xl text-[var(--color-muted)]">
            {ids.length > 0
              ? `${products.length} ${products.length === 1 ? 'piece' : 'pieces'} saved for later.`
              : 'Tap the heart on any piece to save it here for later.'}
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 pt-12">
        {loading ? (
          <div className="py-16 text-center" role="status" aria-live="polite">
            <div className="animate-spin inline-block w-10 h-10 border-2 border-[var(--color-accent)] border-t-transparent rounded-full" />
            <p className="mt-4 text-[var(--color-muted)]">Loading your wishlist…</p>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4" data-testid="wishlist-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-16 text-center" data-testid="wishlist-empty">
            <div className="h-44 w-44">
              <DocumentPlaceholder label="Wishlist" decorative className="h-full w-full" />
            </div>
            <p className="mt-6 font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
              Your wishlist is empty
            </p>
            <p className="mt-2 max-w-sm text-sm text-[var(--color-muted)]">
              Save the pieces you love — they&apos;ll be waiting here whenever you&apos;re ready.
            </p>
            <Link href="/shop" className="btn-primary mt-8">
              Explore the Collection
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
