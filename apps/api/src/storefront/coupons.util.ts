export interface CouponRow {
  CouponId?: string;
  Code: string;
  Description?: string;
  Type: 'percent' | 'flat';
  Value: string | number;
  MinOrder?: string | number;
  MaxDiscount?: string | number | null;
  Active?: boolean;
  UsageLimit?: number | null;
  UsedCount?: number;
  ExpiresOn?: string | Date | null;
}

export interface CouponEvaluation {
  valid: boolean;
  code: string;
  description?: string;
  type?: 'percent' | 'flat';
  value?: number;
  /** Discount amount in rupees, rounded to 2 decimals. */
  discount: number;
  message: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Pure coupon evaluation. Amounts are in rupees (same unit the orders API uses).
 */
export function evaluateCoupon(
  coupon: CouponRow | null | undefined,
  rawCode: string,
  subtotal: number,
  now: Date = new Date(),
): CouponEvaluation {
  const code = (rawCode || '').trim().toUpperCase();

  if (!coupon) {
    return { valid: false, code, discount: 0, message: 'Invalid coupon code. Please check and try again.' };
  }
  if (coupon.Active === false) {
    return { valid: false, code, discount: 0, message: 'This coupon is no longer active.' };
  }
  if (coupon.ExpiresOn && new Date(coupon.ExpiresOn).getTime() < now.getTime()) {
    return { valid: false, code, discount: 0, message: 'This coupon has expired.' };
  }
  if (
    coupon.UsageLimit !== null &&
    coupon.UsageLimit !== undefined &&
    (coupon.UsedCount ?? 0) >= coupon.UsageLimit
  ) {
    return { valid: false, code, discount: 0, message: 'This coupon has reached its usage limit.' };
  }

  const minOrder = Number(coupon.MinOrder ?? 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      code,
      discount: 0,
      message: `A minimum order value of ₹${minOrder.toLocaleString('en-IN')} is required for this coupon.`,
    };
  }

  const value = Number(coupon.Value);
  let discount = coupon.Type === 'percent' ? (subtotal * value) / 100 : value;
  if (coupon.MaxDiscount !== null && coupon.MaxDiscount !== undefined) {
    discount = Math.min(discount, Number(coupon.MaxDiscount));
  }
  discount = Math.max(0, Math.min(round2(discount), subtotal));

  return {
    valid: true,
    code: coupon.Code || code,
    description: coupon.Description ?? '',
    type: coupon.Type,
    value,
    discount,
    message: `Coupon applied — you save ₹${discount.toLocaleString('en-IN')}.`,
  };
}
