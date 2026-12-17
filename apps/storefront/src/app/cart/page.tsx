'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import { formatINR } from '@/lib/utils';
import { useCart } from '@/components/cart-context';
import { fetchProducts } from '@/lib/api';
import { resolveCategoryLabel } from '@/lib/catalog';
import { SmartImage } from '@/components/SmartImage';
import { CouponBox } from '@/components/CouponBox';
import { clearCoupon, loadCoupon, saveCoupon, type StoredCoupon } from '@/lib/coupon-storage';
import type { Product } from '@smartecommerce/shared/types';

function ShoppingBagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
      />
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

export default function CartPage() {
  const { items, updateQuantity, removeItem } = useCart();
  const [catalog, setCatalog] = useState<Product[] | null>(null);
  const [coupon, setCoupon] = useState<StoredCoupon | null>(null);

  useEffect(() => {
    setCoupon(loadCoupon());
  }, []);

  function handleCouponChange(next: StoredCoupon | null) {
    setCoupon(next);
    if (next) saveCoupon(next);
    else clearCoupon();
  }

  // Resolve product details from the live API (demo data as fallback)
  useEffect(() => {
    let mounted = true;
    fetchProducts().then((products) => {
      if (!mounted) return;
      const resolved = products.length > 0 ? products : DEMO_PRODUCTS;
      setCatalog(resolved);
      // Prune orphaned items (product no longer in catalog) so badge & page agree
      const validIds = new Set(resolved.map((p) => p.id));
      const orphans = items.filter((i) => !validIds.has(i.productId));
      if (orphans.length > 0) {
        orphans.forEach((o) => removeItem(o.productId));
      }
    });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const source = catalog ?? DEMO_PRODUCTS;
  const cartItems = items
    .map((item) => ({
      ...item,
      product: source.find((p) => p.id === item.productId),
    }))
    .filter((item): item is typeof item & { product: NonNullable<typeof item.product> } => Boolean(item.product));

  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const couponDiscount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const cartTotal = Math.max(0, subtotal - couponDiscount);
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Loading guard: don't flash "empty" while the catalog resolves
  if (catalog === null && items.length > 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center" role="status" aria-live="polite">
        <div className="animate-spin inline-block w-10 h-10 border-2 border-[var(--color-accent)] border-t-transparent rounded-full" />
        <p className="mt-4 text-[var(--color-muted)]">Loading your cart…</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <div className="mx-auto inline-flex items-center justify-center w-28 h-28 rounded-full bg-gradient-to-br from-amber-100/70 to-stone-100 dark:from-stone-800 dark:to-stone-900 mb-8 ring-1 ring-[var(--color-border)]">
          <ShoppingBagIcon className="w-12 h-12 text-[var(--color-accent)]" />
        </div>
        <p className="eyebrow mb-3">Your Selection</p>
        <h1 className="text-4xl md:text-5xl font-brand font-semibold mb-4 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
          Your cart is empty
        </h1>
        <p className="text-[var(--color-muted)] mb-8 max-w-md mx-auto leading-relaxed">
          Add some beautiful jewellery to your cart — handcrafted pieces await.
        </p>
        <Link href="/shop" className="btn-primary">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 md:py-16">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--color-muted)]">
          <li>
            <Link href="/" className="hover:text-[var(--color-accent)] transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
            Cart
          </li>
        </ol>
      </nav>

      <div className="mb-10">
        <p className="eyebrow mb-3">Your Selection</p>
        <h1 className="text-4xl md:text-5xl font-brand font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
          Shopping Cart
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-5">
          {cartItems.map((item) => {
            const categoryName = resolveCategoryLabel(item.product);
            return (
              <article
                key={item.productId}
                className="elegant-card p-5 sm:p-6 flex flex-col sm:flex-row gap-5 sm:gap-6"
              >
                <Link
                  href={`/product/${item.product.slug}`}
                  className="block w-28 h-28 sm:w-32 sm:h-32 shrink-0 overflow-hidden rounded-2xl"
                  aria-label={`View ${item.product.name}`}
                >
                  <SmartImage
                    src={item.product.images[0]}
                    alt={item.product.name}
                    label={categoryName}
                    className="h-full w-full"
                    imageClassName="transition-transform duration-500 hover:scale-105"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-accent)] mb-1.5">
                    {categoryName} &middot; {item.product.metal}
                  </p>
                  <h2 className="font-brand text-xl sm:text-2xl font-semibold leading-snug mb-1">
                    <Link
                      href={`/product/${item.product.slug}`}
                      className="text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:text-[var(--color-accent)] transition-colors"
                    >
                      {item.product.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-[var(--color-muted)] mb-4">
                    {formatINR(item.product.price)} each
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center border border-[var(--color-border)] rounded-full overflow-hidden bg-[var(--color-surface)]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.product.name}`}
                        className="h-9 w-9 inline-flex items-center justify-center text-lg hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer transition-colors"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span
                        className="min-w-[2.5rem] text-center text-sm font-semibold"
                        data-testid={`qty-${item.productId}`}
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.product.name}`}
                        className="h-9 w-9 inline-flex items-center justify-center text-lg hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer transition-colors"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="text-[var(--color-muted)] hover:text-[var(--color-accent)] text-xs uppercase tracking-[0.16em] cursor-pointer font-medium inline-flex items-center gap-2 transition-colors group"
                      onClick={() => removeItem(item.productId)}
                    >
                      <TrashIcon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start sm:text-right sm:min-w-[8rem] pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--color-border)] sm:border-transparent">
                  <div className="font-brand text-2xl font-semibold text-[var(--color-accent)]">
                    {formatINR(item.product.price * item.quantity)}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)] mt-1">
                    incl. GST
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Cart Summary */}
        <div className="lg:col-span-1">
          <div className="elegant-card hover:-translate-y-0 hover:shadow-[0_18px_50px_-22px_rgba(28,25,23,0.28)] p-7 sm:p-8 sticky top-28">
            <h2 className="font-brand text-2xl font-semibold mb-1 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
              Order Summary
            </h2>
            <div className="ornament mb-7" aria-hidden="true" />
            <div className="mb-6">
              <CouponBox subtotal={subtotal} applied={coupon} onChange={handleCouponChange} />
            </div>
            <dl className="space-y-4 mb-8 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--color-muted)]">Items ({totalItems})</dt>
                <dd className="font-semibold text-[var(--color-foreground)]" data-testid="cart-subtotal">{formatINR(subtotal)}</dd>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400" data-testid="cart-discount">
                  <dt>Coupon discount ({coupon?.code})</dt>
                  <dd className="font-semibold">−{formatINR(couponDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--color-muted)]">Shipping</dt>
                <dd className="font-semibold text-emerald-600 dark:text-emerald-500 uppercase tracking-[0.12em] text-xs">
                  Free
                </dd>
              </div>
              <div className="border-t border-[var(--color-border)] pt-4 mt-4">
                <div className="flex justify-between items-baseline">
                  <dt className="font-brand text-lg font-semibold">Total</dt>
                  <dd className="font-brand text-2xl font-semibold text-[var(--color-accent)]" data-testid="cart-total">
                    {formatINR(cartTotal)}
                  </dd>
                </div>
                <p className="text-[11px] text-[var(--color-muted)] text-right mt-1.5">
                  Inclusive of all taxes
                </p>
              </div>
            </dl>
            <Link href="/checkout" className="btn-primary w-full mb-4">
              Proceed to Checkout
            </Link>
            <Link
              href="/shop"
              className="block text-center text-xs uppercase tracking-[0.18em] text-[var(--color-accent)] hover:text-[var(--color-primary)] dark:hover:text-[var(--color-accent)] transition-colors font-medium"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
