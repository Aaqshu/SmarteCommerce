'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { fetchProductReviews, submitProductReview, type ApiReview } from '@/lib/api';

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

function StarRow({ rating, className = 'h-4 w-4' }: { rating: number; className?: string }) {
  return (
    <div className="flex gap-1" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon
          key={i}
          filled={i <= Math.round(rating)}
          className={`${className} ${i <= Math.round(rating) ? 'text-[var(--color-accent)]' : 'text-stone-300 dark:text-stone-600'}`}
        />
      ))}
    </div>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const loadReviews = useCallback(async () => {
    const rows = await fetchProductReviews(productId);
    setReviews(rows);
    setLoading(false);
  }, [productId]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchProductReviews(productId).then((rows) => {
      if (!mounted) return;
      setReviews(rows);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [productId]);

  const summary = useMemo(() => {
    if (reviews.length === 0) return { average: 0, count: 0 };
    const total = reviews.reduce((sum, r) => sum + r.rating, 0);
    return { average: total / reviews.length, count: reviews.length };
  }, [reviews]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');
    if (name.trim().length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (rating < 1 || rating > 5) {
      setFormError('Please select a star rating.');
      return;
    }
    if (comment.trim().length < 3) {
      setFormError('Please share a few words about the product.');
      return;
    }
    setSubmitting(true);
    try {
      await submitProductReview(productId, {
        customerName: name.trim(),
        rating,
        comment: comment.trim(),
      });
      setName('');
      setRating(0);
      setComment('');
      setShowForm(false);
      setFormSuccess('Thank you! Your review has been published.');
      await loadReviews();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit your review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-24 border-t border-[var(--color-border)] pt-16" data-testid="reviews-section">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">What Our Clients Say</p>
          <h2 className="mb-3 mt-2 font-serif text-4xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
            Customer Reviews
          </h2>
          {!loading && summary.count > 0 && (
            <div className="flex items-center gap-3" data-testid="reviews-summary">
              <StarRow rating={summary.average} />
              <span className="text-sm text-[var(--color-muted)]">
                {summary.average.toFixed(1)} out of 5 · {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn-secondary self-start sm:self-auto"
          onClick={() => {
            setShowForm((open) => !open);
            setFormError('');
          }}
          data-testid="write-review-toggle"
          aria-expanded={showForm}
        >
          {showForm ? 'Cancel' : 'Write a Review'}
        </button>
      </div>

      {formSuccess && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300" role="status">
          {formSuccess}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="elegant-card hover:-translate-y-0 hover:shadow-none mt-8 space-y-5 p-6 sm:p-8" data-testid="review-form">
          <h3 className="font-serif text-xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
            Share Your Experience
          </h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="review-name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
                Your Name
              </label>
              <input
                id="review-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                placeholder="e.g. Priya Sharma"
                className="field-input"
                data-testid="review-name"
                required
              />
            </div>
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
                Your Rating
              </span>
              <div className="flex h-[46px] items-center gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = value <= (hoverRating || rating);
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} star${value === 1 ? '' : 's'}`}
                      data-testid={`review-star-${value}`}
                      onMouseEnter={() => setHoverRating(value)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(value)}
                      className="rounded p-1 transition-transform hover:scale-110"
                    >
                      <StarIcon filled={active} className={`h-7 w-7 ${active ? 'text-[var(--color-accent)]' : 'text-stone-300 dark:text-stone-600'}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="review-comment" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
              Your Review
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="Tell us about the craftsmanship, finish and how it felt to wear…"
              className="field-input resize-y"
              data-testid="review-comment"
              required
            />
          </div>
          {formError && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert" data-testid="review-error">
              {formError}
            </p>
          )}
          <button type="submit" disabled={submitting} className="btn-primary" data-testid="review-submit">
            {submitting ? 'Submitting…' : 'Submit Review'}
          </button>
        </form>
      )}

      <div className="mt-10 space-y-6">
        {loading ? (
          <div className="elegant-card hover:-translate-y-0 hover:shadow-none p-8 text-center" role="status">
            <p className="text-sm text-[var(--color-muted)]">Loading reviews…</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="elegant-card hover:-translate-y-0 hover:shadow-none p-8 text-center" data-testid="reviews-empty">
            <p className="font-serif text-xl text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
              No reviews yet
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Be the first to share your experience with this piece.
            </p>
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="elegant-card p-6" data-testid="review-item">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="font-semibold text-[var(--color-foreground)]">{review.customerName}</div>
                <StarRow rating={review.rating} />
                <div className="text-sm text-[var(--color-muted)] sm:ml-auto">
                  {new Date(review.createdAt).toLocaleDateString('en-IN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </div>
              </div>
              <p className="leading-relaxed text-[var(--color-secondary)] dark:text-stone-300">
                {review.comment}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
