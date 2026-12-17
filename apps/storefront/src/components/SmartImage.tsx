'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { DocumentPlaceholder } from '@/components/DocumentPlaceholder';

interface SmartImageProps {
  src?: string | null;
  /** Describes the image for assistive tech (the placeholder inherits this label). */
  alt: string;
  /** Short uppercase label shown on the placeholder, e.g. the category name. */
  label?: string;
  /** Classes for the outer frame (size, rounding, background). */
  className?: string;
  /** Classes for the `<img>` itself (e.g. hover zoom). */
  imageClassName?: string;
  loading?: 'lazy' | 'eager';
}

/**
 * Image with a graceful "document" placeholder:
 * - missing/empty `src` → placeholder
 * - while loading → placeholder underneath, photo fades in
 * - broken URL (`onError`) → placeholder, never raw alt text
 */
export function SmartImage({
  src,
  alt,
  label,
  className,
  imageClassName,
  loading = 'lazy',
}: SmartImageProps) {
  const validSrc = typeof src === 'string' && src.trim().length > 0 ? src.trim() : null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // The server-rendered <img> can finish loading before hydration attaches
  // `onLoad`, which would leave it hidden behind the placeholder. Reconcile
  // the real load state once the effect runs (and whenever `src` changes).
  useEffect(() => {
    const img = imgRef.current;
    if (!img || validSrc === null) return;
    if (img.complete) {
      if (img.naturalWidth > 0) setLoadedSrc(validSrc);
      else setFailedSrc(validSrc);
    }
  }, [validSrc]);

  const showPhoto = validSrc !== null && failedSrc !== validSrc;
  const photoVisible = showPhoto && loadedSrc === validSrc;
  // An empty alt marks the image as decorative (e.g. inside an already-labelled thumbnail button).
  const decorative = !alt || alt.trim().length === 0;

  return (
    <div
      className={cn(
        'relative isolate overflow-hidden bg-[#F7F6F4] dark:bg-[#121110]',
        className,
      )}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative || undefined}
    >
      {!photoVisible && (
        <DocumentPlaceholder
          label={label}
          decorative
          className="absolute inset-0 h-full w-full"
        />
      )}
      {showPhoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          key={validSrc}
          src={validSrc}
          alt=""
          loading={loading}
          decoding="async"
          draggable={false}
          onLoad={() => setLoadedSrc(validSrc)}
          onError={() => setFailedSrc(validSrc)}
          className={cn(
            'relative h-full w-full object-cover transition-opacity duration-500',
            photoVisible ? 'opacity-100' : 'opacity-0',
            imageClassName,
          )}
        />
      )}
    </div>
  );
}
