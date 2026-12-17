'use client';

import { useState } from 'react';
import { checkPincode, type PincodeCheckResult } from '@/lib/api';

/**
 * Delivery serviceability / ETA checker.
 * Enter a 6-digit PIN code to see the estimated delivery date and COD availability.
 */
export function PincodeCheck({ className }: { className?: string }) {
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PincodeCheckResult | null>(null);

  const handleCheck = async () => {
    const value = pincode.trim();
    if (!/^[1-9]\d{5}$/.test(value)) {
      setResult(null);
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await checkPincode(value);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check delivery for this PIN code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={className}>
      {/* Intentionally not a <form>: this component is embedded inside the checkout <form>. */}
      <div className="flex items-stretch gap-2">
        <label htmlFor="pincode-check-input" className="sr-only">
          Delivery PIN code
        </label>
        <input
          id="pincode-check-input"
          data-testid="pincode-input"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="Enter PIN code"
          value={pincode}
          onChange={(e) => {
            setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
            setError(null);
            setResult(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (!loading) void handleCheck();
            }
          }}
          className="field-input min-w-0 flex-1"
        />
        <button
          type="button"
          onClick={() => void handleCheck()}
          data-testid="pincode-check"
          disabled={loading}
          className="shrink-0 rounded-md border border-[var(--color-primary)] px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)] hover:text-white disabled:opacity-50 dark:border-[var(--color-accent)] dark:text-[var(--color-accent)] dark:hover:bg-[var(--color-accent)] dark:hover:text-black"
        >
          {loading ? 'Checking…' : 'Check'}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-red-600" role="alert" data-testid="pincode-error">
          {error}
        </p>
      )}

      {result && (
        <div
          className="mt-3 rounded-md border border-green-200 bg-green-50 px-3 py-2.5 text-xs text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
          data-testid="pincode-result"
        >
          <p className="font-semibold">
            {result.serviceable ? '✓ ' : ''}
            {result.message}
          </p>
          <p className="mt-1 opacity-80">
            {result.courier} · Estimated {result.estimatedDays} day{result.estimatedDays === 1 ? '' : 's'}
            {result.codAvailable ? ' · Cash on Delivery available' : ' · Prepaid only'}
          </p>
        </div>
      )}
    </div>
  );
}
