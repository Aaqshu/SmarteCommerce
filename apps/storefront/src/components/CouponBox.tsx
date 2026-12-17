'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchActiveCoupons, validateCoupon, type ActiveCoupon } from '@/lib/api';
import type { StoredCoupon } from '@/lib/coupon-storage';
import { formatINR } from '@/lib/utils';

interface CouponBoxProps {
  /** Cart subtotal in paise. */
  subtotal: number;
  applied: StoredCoupon | null;
  /** Called with the new coupon (or null when removed/invalidated). Parent persists it. */
  onChange: (coupon: StoredCoupon | null) => void;
  className?: string;
}

export function CouponBox({ subtotal, applied, onChange, className }: CouponBoxProps) {
  const [code, setCode] = useState(applied?.code ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeCoupons, setActiveCoupons] = useState<ActiveCoupon[]>([]);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Load active coupons as hints (best-effort).
  useEffect(() => {
    let mounted = true;
    fetchActiveCoupons().then((coupons) => {
      if (mounted) setActiveCoupons(coupons);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Keep the input in sync when the applied coupon changes externally.
  useEffect(() => {
    if (applied) setCode(applied.code);
  }, [applied?.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-validate the applied coupon when the subtotal changes (e.g. quantity edits).
  const appliedCode = applied?.code;
  useEffect(() => {
    if (!appliedCode) return;
    let cancelled = false;
    validateCoupon(appliedCode, subtotal).then((result) => {
      if (cancelled) return;
      if (!result.valid) {
        onChangeRef.current(null);
        setSuccess('');
        setError(result.message || 'This coupon is no longer valid for your cart.');
        return;
      }
      const currentDiscount = applied?.discount ?? -1;
      if (result.discount !== currentDiscount) {
        onChangeRef.current({
          code: result.code,
          description: result.description,
          discount: result.discount,
        });
      }
    }).catch(() => {
      if (cancelled) return;
      onChangeRef.current(null);
      setSuccess('');
      setError('Could not verify your coupon. Please apply it again.');
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedCode, subtotal]);

  async function applyCoupon(rawCode: string) {
    const trimmed = rawCode.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter a coupon code.');
      setSuccess('');
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const result = await validateCoupon(trimmed, subtotal);
      if (!result.valid) {
        setError(result.message || 'This coupon code is not valid.');
        if (applied) onChange(null);
        return;
      }
      onChange({
        code: result.code,
        description: result.description,
        discount: result.discount,
      });
      setCode(result.code);
      setSuccess(result.message || `Coupon ${result.code} applied!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not validate this coupon.');
    } finally {
      setBusy(false);
    }
  }

  function removeCoupon() {
    onChange(null);
    setCode('');
    setError('');
    setSuccess('');
  }

  return (
    <div className={className} data-testid="coupon-box">
      {applied ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <span aria-hidden="true">✓</span>
                <span data-testid="coupon-applied-code">{applied.code}</span>
                <span className="font-normal">applied</span>
              </p>
              {applied.description && (
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">{applied.description}</p>
              )}
              <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400" data-testid="coupon-discount">
                You save {formatINR(applied.discount)}
              </p>
            </div>
            <button
              type="button"
              onClick={removeCoupon}
              data-testid="coupon-remove"
              className="shrink-0 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800 underline-offset-2 hover:underline dark:text-emerald-300"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void applyCoupon(code);
            }}
          >
            <label htmlFor="coupon-code" className="sr-only">
              Coupon code
            </label>
            <input
              id="coupon-code"
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              autoComplete="off"
              disabled={busy}
              data-testid="coupon-input"
              className="field-input flex-1 uppercase tracking-[0.08em]"
            />
            <button
              type="submit"
              disabled={busy}
              data-testid="coupon-apply"
              className="btn-secondary shrink-0 px-5 py-3 text-xs"
            >
              {busy ? 'Checking…' : 'Apply'}
            </button>
          </form>
          {error && (
            <p className="mt-2 text-xs text-red-600 dark:text-red-400" role="alert" data-testid="coupon-error">
              {error}
            </p>
          )}
          {success && (
            <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400" role="status" data-testid="coupon-success">
              {success}
            </p>
          )}
          {activeCoupons.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
                Offers:
              </span>
              {activeCoupons.map((coupon) => (
                <button
                  key={coupon.code}
                  type="button"
                  disabled={busy}
                  title={coupon.description}
                  onClick={() => {
                    setCode(coupon.code);
                    void applyCoupon(coupon.code);
                  }}
                  data-testid={`coupon-offer-${coupon.code}`}
                  className="rounded-full border border-dashed border-[var(--color-accent)] px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[var(--color-accent)] transition-colors hover:bg-[#A16207]/10 disabled:opacity-50"
                >
                  {coupon.code}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
