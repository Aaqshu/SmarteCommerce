import { evaluateCoupon, type CouponRow } from '../src/storefront/coupons.util';

describe('evaluateCoupon', () => {
  const percent: CouponRow = {
    Code: 'WELCOME10',
    Description: '10% off up to ₹2,000',
    Type: 'percent',
    Value: 10,
    MinOrder: 2000,
    MaxDiscount: 2000,
    Active: true,
    UsageLimit: null,
    UsedCount: 0,
    ExpiresOn: null,
  };
  const flat: CouponRow = {
    Code: 'GOLD500',
    Type: 'flat',
    Value: 500,
    MinOrder: 5000,
    MaxDiscount: null,
    Active: true,
  };

  it('applies a percent coupon capped at MaxDiscount', () => {
    const r = evaluateCoupon(percent, 'welcome10', 50000);
    expect(r).toMatchObject({ valid: true, code: 'WELCOME10', discount: 2000 });
  });

  it('computes percent discount below the cap', () => {
    const r = evaluateCoupon(percent, 'WELCOME10', 3000);
    expect(r.valid).toBe(true);
    expect(r.discount).toBe(300);
  });

  it('rejects below minimum order value', () => {
    const r = evaluateCoupon(percent, 'WELCOME10', 1999);
    expect(r.valid).toBe(false);
    expect(r.message).toContain('minimum order');
  });

  it('applies a flat coupon and never exceeds subtotal', () => {
    expect(evaluateCoupon(flat, 'GOLD500', 8000).discount).toBe(500);
    const capped = evaluateCoupon({ ...flat, MinOrder: 0, Value: 9999 }, 'GOLD500', 8000);
    expect(capped.discount).toBe(8000);
  });

  it('rejects unknown, inactive, expired and exhausted coupons', () => {
    expect(evaluateCoupon(null, 'NOPE', 5000).valid).toBe(false);
    expect(evaluateCoupon({ ...percent, Active: false }, 'WELCOME10', 5000).valid).toBe(false);
    expect(
      evaluateCoupon({ ...percent, ExpiresOn: '2020-01-01' }, 'WELCOME10', 5000, new Date('2026-01-01')).message,
    ).toContain('expired');
    expect(
      evaluateCoupon({ ...percent, UsageLimit: 10, UsedCount: 10 }, 'WELCOME10', 5000).message,
    ).toContain('usage limit');
  });
});
