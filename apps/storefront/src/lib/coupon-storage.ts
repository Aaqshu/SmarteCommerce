export interface StoredCoupon {
  code: string;
  description?: string;
  /** Discount amount in paise. */
  discount: number;
}

const STORAGE_KEY = 'zainab_coupon_v1';

export function loadCoupon(): StoredCoupon | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCoupon>;
    if (!parsed || typeof parsed.code !== 'string' || typeof parsed.discount !== 'number') {
      return null;
    }
    return {
      code: parsed.code,
      description: typeof parsed.description === 'string' ? parsed.description : undefined,
      discount: Math.max(0, parsed.discount),
    };
  } catch {
    return null;
  }
}

export function saveCoupon(coupon: StoredCoupon): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(coupon));
  } catch {
    // ignore storage failures
  }
}

export function clearCoupon(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
