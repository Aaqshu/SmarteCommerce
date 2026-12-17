'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import type { Product } from '@smartecommerce/shared/types';
import { formatINR } from '@/lib/utils';
import { fetchProducts } from '@/lib/api';
import { resolveCategoryLabel } from '@/lib/catalog';
import { useCart } from '@/components/cart-context';
import { SmartImage } from '@/components/SmartImage';

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
      />
    </svg>
  );
}

export function CartDrawer() {
  const { items, isDrawerOpen, closeDrawer, updateQuantity, removeItem, totalItems } = useCart();
  const pathname = usePathname();
  const [catalog, setCatalog] = useState<Product[] | null>(null);

  // Resolve product details once, the first time the drawer opens.
  useEffect(() => {
    if (!isDrawerOpen || catalog !== null) return;
    let mounted = true;
    fetchProducts().then((products) => {
      if (!mounted) return;
      setCatalog(products.length > 0 ? products : DEMO_PRODUCTS);
    });
    return () => {
      mounted = false;
    };
  }, [isDrawerOpen, catalog]);

  // Close on route change.
  useEffect(() => {
    closeDrawer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Escape to close + lock body scroll while open.
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDrawerOpen, closeDrawer]);

  const source = catalog ?? DEMO_PRODUCTS;
  const cartItems = items
    .map((item) => ({
      ...item,
      product: source.find((p) => p.id === item.productId),
    }))
    .filter((item): item is typeof item & { product: NonNullable<typeof item.product> } => Boolean(item.product));

  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div
      className={`fixed inset-0 z-[70] ${isDrawerOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isDrawerOpen}
      data-testid="cart-drawer-root"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close cart"
        tabIndex={isDrawerOpen ? 0 : -1}
        onClick={closeDrawer}
        className={`absolute inset-0 bg-stone-950/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isDrawerOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        data-testid="cart-drawer"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-[var(--color-border)] bg-[var(--color-bg)] shadow-2xl transition-transform duration-300 ease-out ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-5">
          <div>
            <p className="eyebrow">Your Selection</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
              Shopping Cart {totalItems > 0 && <span className="text-base font-normal text-[var(--color-muted)]">({totalItems})</span>}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            data-testid="cart-drawer-close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-primary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] dark:text-[var(--color-foreground)]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cartItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-xl text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                Your cart is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-[var(--color-muted)]">
                Discover handcrafted jewellery made to be treasured.
              </p>
              <Link href="/shop" onClick={closeDrawer} className="btn-primary mt-6">
                Continue Shopping
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {cartItems.map((item) => (
                <li
                  key={item.productId}
                  className="flex gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
                >
                  <Link
                    href={`/product/${item.product.slug}`}
                    onClick={closeDrawer}
                    className="block h-20 w-20 shrink-0 overflow-hidden rounded-xl"
                    aria-label={`View ${item.product.name}`}
                  >
                    <SmartImage
                      src={item.product.images[0]}
                      alt={item.product.name}
                      label={resolveCategoryLabel(item.product)}
                      className="h-full w-full"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.product.slug}`}
                      onClick={closeDrawer}
                      className="block truncate font-serif text-base font-semibold text-[var(--color-primary)] transition-colors hover:text-[var(--color-accent)] dark:text-[var(--color-foreground)]"
                    >
                      {item.product.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--color-muted)]">{formatINR(item.product.price)}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-bg)]">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.product.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        >
                          −
                        </button>
                        <span className="min-w-[1.75rem] text-center text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.product.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-[var(--color-accent)]">
                          {formatINR(item.product.price * item.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.product.name}`}
                          className="text-[var(--color-muted)] transition-colors hover:text-[var(--color-accent)]"
                          onClick={() => removeItem(item.productId)}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-5">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-sm text-[var(--color-muted)]">Subtotal</span>
              <span className="font-serif text-2xl font-semibold text-[var(--color-accent)]" data-testid="cart-drawer-subtotal">
                {formatINR(subtotal)}
              </span>
            </div>
            <p className="mb-4 text-[11px] text-[var(--color-muted)]">Inclusive of all taxes · Free shipping</p>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/cart" onClick={closeDrawer} className="btn-secondary justify-center">
                View Cart
              </Link>
              <Link href="/checkout" onClick={closeDrawer} className="btn-primary justify-center">
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
