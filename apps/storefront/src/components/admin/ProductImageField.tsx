'use client';

import { useId, useRef, useState } from 'react';
import { SmartImage } from '@/components/SmartImage';
import { uploadProductImage } from '@/lib/api';

const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

interface ProductImageFieldProps {
  value: string[];
  onChange: (urls: string[]) => void;
}

/**
 * Multi-image picker used by admin create/edit forms.
 * Supports adding image URLs and/or uploading several image files at once.
 * The first image in the list is the product's cover image.
 */
export function ProductImageField({ value, onChange }: ProductImageFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const draftRef = useRef('');
  const valueRef = useRef(value);
  valueRef.current = value;

  const [draft, setDraft] = useState('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function commitDraft() {
    const raw = draftRef.current.trim();
    if (!raw) return;
    draftRef.current = '';
    setDraft('');
    if (!/^(https?:\/\/|\/)/i.test(raw)) {
      setError('Enter a valid image URL starting with http:// or https://.');
      return;
    }
    if (valueRef.current.includes(raw)) {
      setError(null);
      return;
    }
    setError(null);
    setStatus(null);
    const next = [...valueRef.current, raw];
    valueRef.current = next;
    onChange(next);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    // Reset so picking the same file(s) again still fires onChange.
    e.target.value = '';
    if (files.length === 0) return;

    setError(null);
    setStatus(null);
    const next = [...valueRef.current];
    let uploaded = 0;
    const failures: string[] = [];

    setProgress({ done: 0, total: files.length });
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProgress({ done: i, total: files.length });
      if (file.size > MAX_UPLOAD_BYTES) {
        failures.push(`${file.name}: exceeds 5 MB`);
        continue;
      }
      try {
        const { url } = await uploadProductImage(file);
        next.push(url);
        uploaded += 1;
        valueRef.current = next;
        onChange(next);
      } catch (err) {
        failures.push(`${file.name}: ${err instanceof Error ? err.message : 'upload failed'}`);
      }
    }
    setProgress(null);
    if (uploaded > 0) {
      setStatus(`Uploaded ${uploaded} image${uploaded > 1 ? 's' : ''}.`);
    }
    if (failures.length > 0) {
      setError(failures.join(' · '));
    }
  }

  function removeAt(index: number) {
    const next = valueRef.current.filter((_, i) => i !== index);
    valueRef.current = next;
    onChange(next);
    setError(null);
  }

  function makeCover(index: number) {
    if (index <= 0) return;
    const current = [...valueRef.current];
    const [picked] = current.splice(index, 1);
    const next = [picked, ...current];
    valueRef.current = next;
    onChange(next);
  }

  const uploading = progress !== null;

  return (
    <div>
      <label htmlFor={`${inputId}-url`} className="block text-sm font-semibold mb-2 text-[var(--color-foreground)]">
        Product Images
        {value.length > 0 && (
          <span data-testid="image-count" className="ml-2 font-normal text-xs text-gray-500 dark:text-gray-400">
            {value.length} added
          </span>
        )}
      </label>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="url"
          id={`${inputId}-url`}
          data-testid="image-url-input"
          value={draft}
          onChange={(e) => {
            draftRef.current = e.target.value;
            setDraft(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitDraft();
            }
          }}
          onBlur={commitDraft}
          className="flex-1 min-w-0 px-4 py-2 border border-[var(--color-border)] rounded bg-white dark:bg-stone-900 text-[var(--color-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          placeholder="Paste an image URL and press Enter or Add URL"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={commitDraft}
            data-testid="image-add-url-button"
            className="inline-flex items-center justify-center whitespace-nowrap px-4 py-2 rounded border border-[var(--color-border)] bg-transparent text-sm font-semibold uppercase tracking-wide text-[var(--color-foreground)] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            Add URL
          </button>
          <input
            ref={fileInputRef}
            type="file"
            id={`${inputId}-file`}
            data-testid="image-upload-input"
            accept={ACCEPTED_TYPES}
            multiple
            onChange={handleFileChange}
            className="sr-only"
            disabled={uploading}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            data-testid="image-upload-button"
            className="inline-flex items-center justify-center whitespace-nowrap px-5 py-2 rounded border border-[var(--color-primary)] bg-transparent text-sm font-semibold uppercase tracking-wide text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed dark:border-[var(--color-foreground)] dark:text-[var(--color-foreground)] dark:hover:bg-[var(--color-foreground)] dark:hover:text-[var(--color-background)]"
          >
            {uploading
              ? `Uploading ${Math.min(progress.done + 1, progress.total)}/${progress.total}…`
              : 'Upload Images'}
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        Add one or more images: paste an image URL or upload files (JPG, PNG, WebP, GIF or AVIF, max 5 MB each).
        The first image is used as the cover photo on listings.
      </p>

      {status && !error && (
        <p data-testid="image-upload-status" className="text-xs text-green-700 dark:text-green-400 mt-1">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" data-testid="image-upload-error" className="text-xs text-red-600 dark:text-red-400 mt-1">
          {error}
        </p>
      )}

      {value.length > 0 && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" data-testid="image-preview-grid">
          {value.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              data-testid={`image-preview-${idx}`}
              className="relative group rounded-lg border border-[var(--color-border)] bg-stone-50 dark:bg-stone-800 p-1.5"
            >
              <SmartImage
                src={url}
                alt={`Product image ${idx + 1} preview`}
                className="aspect-square w-full rounded"
                loading="eager"
              />
              {idx === 0 && (
                <span className="absolute left-2 top-2 rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  Cover
                </span>
              )}
              <div className="mt-1.5 flex items-center justify-between gap-1">
                {idx === 0 ? (
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">Main photo</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(idx)}
                    data-testid={`image-make-cover-${idx}`}
                    className="text-[11px] font-medium text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:underline"
                  >
                    Make cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  data-testid={`image-remove-${idx}`}
                  className="text-[11px] font-medium text-red-600 dark:text-red-400 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
