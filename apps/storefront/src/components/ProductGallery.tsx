'use client';

import { useState } from 'react';
import { SmartImage } from '@/components/SmartImage';

interface ProductGalleryProps {
  images: string[];
  name: string;
  /** Short label for the placeholder when a photo is missing (e.g. the category). */
  category?: string;
}

export function ProductGallery({ images, name, category }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const safeImages = (images ?? []).filter((img) => typeof img === 'string' && img.trim().length > 0);
  const placeholderLabel = category || 'Image';

  if (safeImages.length === 0) {
    return (
      <div className="doc-tile overflow-hidden p-3">
        <SmartImage
          src={null}
          alt={`${name} — image coming soon`}
          label={placeholderLabel}
          loading="eager"
          className="aspect-square rounded-[18px] bg-gradient-to-b from-[#FBFAF8] to-[#EDEBE7] dark:from-[#1F1C1A] dark:to-[#131110]"
        />
      </div>
    );
  }

  const activeIndex = Math.min(active, safeImages.length - 1);
  const total = safeImages.length;
  const showPrev = () => setActive((activeIndex - 1 + total) % total);
  const showNext = () => setActive((activeIndex + 1) % total);

  return (
    <div>
      <div className="doc-tile relative overflow-hidden p-3" data-testid="product-gallery">
        <SmartImage
          key={safeImages[activeIndex]}
          src={safeImages[activeIndex]}
          alt={`${name} — view ${activeIndex + 1}`}
          label={placeholderLabel}
          loading="eager"
          className="aspect-square rounded-[18px] bg-gradient-to-b from-[#FBFAF8] to-[#EDEBE7] dark:from-[#1F1C1A] dark:to-[#131110]"
        />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={showPrev}
              aria-label="Previous image"
              data-testid="gallery-prev"
              className="absolute left-5 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-white/90 text-[var(--color-foreground)] shadow-sm transition-colors hover:bg-white dark:bg-stone-900/90 dark:hover:bg-stone-900"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next image"
              data-testid="gallery-next"
              className="absolute right-5 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-white/90 text-[var(--color-foreground)] shadow-sm transition-colors hover:bg-white dark:bg-stone-900/90 dark:hover:bg-stone-900"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
            <span
              data-testid="gallery-counter"
              className="absolute bottom-5 right-5 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white"
            >
              {activeIndex + 1} / {total}
            </span>
          </>
        )}
      </div>
      {safeImages.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3">
          {safeImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Show image ${idx + 1} of ${name}`}
              aria-pressed={activeIndex === idx}
              className={`aspect-square cursor-pointer overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#FBFAF8] to-[#EDEBE7] p-0.5 transition-all dark:from-[#1F1C1A] dark:to-[#131110] ${
                activeIndex === idx
                  ? 'border-[var(--color-accent)]'
                  : 'border-transparent opacity-70 hover:border-[var(--color-border)] hover:opacity-100'
              }`}
            >
              <SmartImage
                src={img}
                alt=""
                label={placeholderLabel}
                className="h-full w-full rounded-lg"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
