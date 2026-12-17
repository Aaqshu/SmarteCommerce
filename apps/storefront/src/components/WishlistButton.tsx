'use client';

import { useWishlist } from '@/components/wishlist-context';
import { cn } from '@/lib/utils';

export function HeartIcon({ filled, className }: { filled?: boolean; className?: string }) {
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
        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
      />
    </svg>
  );
}

/** Full-width labelled wishlist toggle used on the product page. */
export function WishlistButton({ productId, className }: { productId: string; className?: string }) {
  const { has, toggle } = useWishlist();
  const saved = has(productId);

  return (
    <button
      type="button"
      onClick={() => toggle(productId)}
      aria-pressed={saved}
      data-testid="wishlist-toggle"
      className={cn(
        'btn-secondary',
        saved && 'border-[var(--color-accent)] text-[var(--color-accent)]',
        className,
      )}
    >
      <HeartIcon filled={saved} className="h-4 w-4" />
      <span>{saved ? 'Saved' : 'Wishlist'}</span>
    </button>
  );
}

/** Compact heart icon toggle used on product cards. */
export function WishlistHeartButton({
  productId,
  productName,
  className,
}: {
  productId: string;
  productName?: string;
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const saved = has(productId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${productName ?? 'item'} from wishlist` : `Save ${productName ?? 'item'} to wishlist`}
      data-testid={`wishlist-btn-${productId}`}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-white/95 text-[var(--color-primary)] shadow-sm backdrop-blur transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] dark:bg-[#181615]/95 dark:text-stone-200',
        saved && 'border-[var(--color-accent)] text-[var(--color-accent)]',
        className,
      )}
    >
      <HeartIcon filled={saved} className="h-4 w-4" />
    </button>
  );
}
