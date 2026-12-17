'use client';

import Link from 'next/link';
import type { Product } from '@smartecommerce/shared/types';
import { formatINR } from '@/lib/utils';
import { resolveCategoryLabel } from '@/lib/catalog';
import { SmartImage } from '@/components/SmartImage';
import { WishlistHeartButton } from '@/components/WishlistButton';

interface ProductCardProps {
  product: Product;
}

function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
      />
    </svg>
  );
}

export function ProductCard({ product }: ProductCardProps) {
  const ratingCount = product.ratingCount ?? product.reviews.length;
  const avgRating =
    product.ratingAverage ?? (product.reviews.length > 0
      ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
      : 0);
  const categoryName = resolveCategoryLabel(product);
  const hasDiscount = product.mrp > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;

  return (
    <article className="group relative h-full">
      <Link href={`/product/${product.slug}`} className="block h-full">
        <div className="elegant-card flex h-full flex-col overflow-hidden">
          <div className="relative">
            <SmartImage
              src={product.images[0]}
              alt={product.name}
              label={categoryName}
              className="aspect-square"
              imageClassName="transition-transform duration-700 ease-out group-hover:scale-105"
            />
            {product.featured && (
              <span className="absolute right-14 top-3 rounded-full bg-[var(--color-accent)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white shadow-sm">
                Featured
              </span>
            )}
            {product.stock === 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-[var(--color-primary)]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white">
                Out of stock
              </span>
            )}
            {discountPercent > 0 && (
              <span
                className="absolute bottom-3 left-3 rounded-full bg-emerald-700 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-sm"
                data-testid="discount-badge"
              >
                {discountPercent}% off
              </span>
            )}
          </div>

          <div className="flex flex-1 flex-col p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--color-muted)]">
                {categoryName}
              </span>
              {product.metal && (
                <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--color-accent)]">
                  {product.metal}
                  {product.purity ? ` · ${product.purity}` : ''}
                </span>
              )}
            </div>

            <h3 className="mb-2 font-serif text-xl font-semibold leading-tight text-[var(--color-primary)] transition-colors duration-200 group-hover:text-[var(--color-accent)] dark:text-[var(--color-foreground)]">
              {product.name}
            </h3>

            {ratingCount > 0 ? (
              <div className="mb-3 flex items-center gap-2" data-testid="card-rating">
                <div className="flex gap-0.5" aria-label={`Rated ${avgRating.toFixed(1)} out of 5`}>
                  {[...Array(5)].map((_, i) => (
                    <StarIcon
                      key={i}
                      filled={i < Math.round(avgRating)}
                      className={`h-3.5 w-3.5 ${
                        i < Math.round(avgRating)
                          ? 'text-[var(--color-accent)]'
                          : 'text-stone-300 dark:text-stone-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-[var(--color-muted)]">
                  {avgRating.toFixed(1)} ({ratingCount})
                </span>
              </div>
            ) : (
              <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-[var(--color-muted)]/80">
                New arrival
              </p>
            )}

            <div className="mt-auto">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-lg font-semibold text-[var(--color-accent)]">
                  {formatINR(product.price)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-xs text-[var(--color-muted)] line-through">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      ({discountPercent}% off)
                    </span>
                  </>
                )}
                <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--color-muted)]">
                  incl. GST
                </span>
              </div>
              {product.stock > 0 && product.stock <= 5 && (
                <p className="mt-2 text-xs font-medium text-[var(--color-accent)]">
                  Only {product.stock} left in stock
                </p>
              )}
            </div>
          </div>
        </div>
      </Link>
      <WishlistHeartButton
        productId={product.id}
        productName={product.name}
        className="absolute right-3 top-3 z-10"
      />
    </article>
  );
}
