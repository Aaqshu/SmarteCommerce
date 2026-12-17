'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import { formatINR } from '@/lib/utils';
import { useCart } from '@/components/cart-context';
import { fetchProducts, createCart, placeOrder, createPaymentOrder } from '@/lib/api';
import { resolveCategoryLabel } from '@/lib/catalog';
import { SmartImage } from '@/components/SmartImage';
import { CouponBox } from '@/components/CouponBox';
import { PincodeCheck } from '@/components/PincodeCheck';
import { clearCoupon, loadCoupon, saveCoupon, type StoredCoupon } from '@/lib/coupon-storage';
import type { Product } from '@smartecommerce/shared/types';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </svg>
  );
}

export default function CheckoutPage() {
  const { items, totalItems, subtotal: _subtotal, clearCart } = useCart();
  const [customerType, setCustomerType] = useState<'B2C' | 'B2B'>('B2C');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('online');
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [placedTotal, setPlacedTotal] = useState(0);
  const [catalog, setCatalog] = useState<Product[] | null>(null);
  const [placing, setPlacing] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState('');
  const [coupon, setCoupon] = useState<StoredCoupon | null>(null);

  // Restore any applied coupon saved from the cart page.
  useEffect(() => {
    setCoupon(loadCoupon());
  }, []);

  function handleCouponChange(next: StoredCoupon | null) {
    setCoupon(next);
    if (next) saveCoupon(next);
    else clearCoupon();
  }

  // Resolve product details from the live API (demo data as fallback)
  useEffect(() => {
    let mounted = true;
    fetchProducts().then((products) => {
      if (mounted) setCatalog(products.length > 0 ? products : DEMO_PRODUCTS);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const source = catalog ?? DEMO_PRODUCTS;
  const cartItems = items
    .map((item) => ({
      ...item,
      product: source.find((p) => p.id === item.productId),
    }))
    .filter((item): item is typeof item & { product: NonNullable<typeof item.product> } => Boolean(item.product));

  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const couponDiscount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const total = Math.max(0, subtotal - couponDiscount);

  function resetCoupon() {
    setCoupon(null);
    clearCoupon();
  }

  // Load Razorpay checkout script dynamically
  function loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function handlePlaceOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setPaymentNotice('');

    if (cartItems.length === 0) {
      setError('Your cart is empty. Add items before placing an order.');
      return;
    }

    const form = e.currentTarget;
    const fullName = (form.elements.namedItem('fullName') as HTMLInputElement)?.value.trim() ?? '';
    const phone = (form.elements.namedItem('phone') as HTMLInputElement)?.value.trim() ?? '';
    const address = (form.elements.namedItem('address1') as HTMLInputElement)?.value.trim() ?? '';
    const city = (form.elements.namedItem('city') as HTMLInputElement)?.value.trim() ?? '';
    const state = (form.elements.namedItem('state') as HTMLInputElement)?.value.trim() ?? '';
    const pincode = (form.elements.namedItem('pincode') as HTMLInputElement)?.value.trim() ?? '';

    if (!fullName || !phone || !address || !city || !state || !pincode) {
      setError('Please fill in all required shipping fields (name, phone, address, city, state, PIN).');
      return;
    }
    if (!/^\+?\d{10,15}$/.test(phone.replace(/\s/g, ''))) {
      setError('Please enter a valid phone number (10-15 digits).');
      return;
    }
    if (!/^\d{6}$/.test(pincode)) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }

    let gstin: string | undefined;
    if (customerType === 'B2B') {
      gstin = (form.elements.namedItem('gstin') as HTMLInputElement)?.value.trim() ?? '';
      if (!/^[0-9A-Z]{15}$/.test(gstin)) {
        setError('Please enter a valid 15-character GSTIN (B2B orders require it).');
        return;
      }
    }

    setPlacing(true);

    try {
      // Generate a unique cart ID for this checkout attempt
      const cartId = `browser-${Date.now()}`;

      // Seed the server cart from the browser cart
      await createCart(
        cartId,
        cartItems.map((item) => ({ productId: item.productId, quantity: item.quantity }))
      );

      // Normalize phone: ensure it has country code
      const normalizedPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;

      // Determine payment method
      const useOnlinePayment = paymentMethod === 'online';
      let apiPaymentMethod: 'cod' | 'razorpay' = useOnlinePayment ? 'razorpay' : 'cod';

      // Place the order
      const order = await placeOrder(cartId, {
        phone: normalizedPhone,
        firstName: fullName,
        paymentMethod: apiPaymentMethod,
        sellerState: state.toUpperCase().slice(0, 2),
        buyerState: state.toUpperCase().slice(0, 2),
        customerGstin: gstin,
        notes: `Address: ${address}, ${city}, ${state} ${pincode}`,
        ...(coupon ? { couponCode: coupon.code } : {}),
      });

      // If online payment is selected, try Razorpay flow
      if (useOnlinePayment) {
        const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

        // Check if Razorpay is configured
        if (!razorpayKey) {
          setPaymentNotice('Online payment will be available soon. Your order has been placed as Cash on Delivery.');
          setOrderNumber(order.orderNumber);
          setPlacedTotal(order.grandTotal || total);
          setPlaced(true);
          clearCart();
          resetCoupon();
          setPlacing(false);
          return;
        }

        try {
          // Create Razorpay payment order
          const razorpayOrderId = await createPaymentOrder(order.orderId);

          // Load Razorpay script
          const scriptLoaded = await loadRazorpayScript();
          if (!scriptLoaded) {
            throw new Error('Failed to load Razorpay checkout');
          }

          // Open Razorpay checkout
          const options = {
            key: razorpayKey,
            order_id: razorpayOrderId,
            amount: order.grandTotal, // Amount in paise
            currency: 'INR',
            name: 'Zainab Jewellers',
            description: `Order ${order.orderNumber}`,
            prefill: {
              name: fullName,
              contact: normalizedPhone,
            },
            theme: {
              color: '#8B7355',
            },
            handler: function (response: any) {
              // Payment successful
              setOrderNumber(order.orderNumber);
              setPlacedTotal(order.grandTotal || total);
              setPlaced(true);
              clearCart();
              resetCoupon();
              setPlacing(false);
            },
            modal: {
              ondismiss: function () {
                // Payment cancelled
                setError('Payment was cancelled. Please try again or choose Cash on Delivery.');
                setPlacing(false);
              },
            },
          };

          const razorpay = new window.Razorpay(options);
          razorpay.open();
          return; // Exit here, handler will complete the flow
        } catch (paymentError) {
          // Payment endpoint failed, fall back to COD
          console.error('Payment setup failed, falling back to COD:', paymentError);
          setPaymentNotice('Online payment is temporarily unavailable. Your order has been placed as Cash on Delivery.');
          setOrderNumber(order.orderNumber);
          setPlacedTotal(order.grandTotal || total);
          setPlaced(true);
          clearCart();
          resetCoupon();
          setPlacing(false);
          return;
        }
      }

      // COD flow: show success immediately
      setOrderNumber(order.orderNumber);
      setPlacedTotal(order.grandTotal || total);
      setPlaced(true);
      clearCart();
      resetCoupon();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  }

  if (placed) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 mb-8">
          <CheckCircleIcon className="w-14 h-14 text-green-600 dark:text-green-500" />
        </div>
        <p className="eyebrow mb-3">Thank You</p>
        <h1 className="text-4xl md:text-5xl font-brand font-semibold mb-6 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
          Order Placed Successfully!
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-3 max-w-2xl mx-auto">
          Your order{' '}
          <span className="font-bold text-[var(--color-accent)]">{orderNumber}</span> has been confirmed.
        </p>
        {paymentNotice && (
          <div className="max-w-lg mx-auto mb-6 p-4 rounded-md bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700">
            <p className="text-sm text-blue-700 dark:text-blue-300">{paymentNotice}</p>
          </div>
        )}
        <div className="elegant-card inline-block px-8 py-6 mb-10 text-left">
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <span className="text-gray-600 dark:text-gray-400">Payment method:</span>
              <div className="font-semibold text-[var(--color-foreground)] mt-1">
                {paymentMethod === 'online' ? 'Online Payment' : 'Cash on Delivery'}
              </div>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-400">Total:</span>
              <div className="font-serif font-bold text-xl text-[var(--color-accent)] mt-1">
                {formatINR(placedTotal)}
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <Link href="/shop" className="btn-primary inline-block">
            Continue Shopping
          </Link>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            We'll send a confirmation email shortly
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 md:py-16">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--color-muted)]">
          <li>
            <Link href="/" className="hover:text-[var(--color-accent)] transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/cart" className="hover:text-[var(--color-accent)] transition-colors">
              Cart
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
            Checkout
          </li>
        </ol>
      </nav>
      <div className="mb-10">
        <p className="eyebrow mb-3">Secure Checkout</p>
        <h1 className="text-4xl md:text-5xl font-brand font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
          Checkout
        </h1>
      </div>

      <form onSubmit={handlePlaceOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Type */}
            <div className="elegant-card hover:-translate-y-0 hover:shadow-[0_1px_2px_rgba(28,25,23,0.04),0_18px_44px_-24px_rgba(28,25,23,0.24)] p-6 sm:p-8">
              <h2 className="font-brand font-semibold text-2xl mb-5 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                Customer Type
              </h2>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="customerType"
                    checked={customerType === 'B2C'}
                    onChange={() => setCustomerType('B2C')}
                  />
                  Individual (B2C)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="customerType"
                    checked={customerType === 'B2B'}
                    onChange={() => setCustomerType('B2B')}
                  />
                  Business (B2B)
                </label>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="elegant-card hover:-translate-y-0 hover:shadow-[0_1px_2px_rgba(28,25,23,0.04),0_18px_44px_-24px_rgba(28,25,23,0.24)] p-6 sm:p-8">
              <h2 className="font-brand font-semibold text-2xl mb-5 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                Shipping Address
              </h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">Full Name *</label>
                    <input
                      name="fullName"
                      type="text"
                      className="field-input"
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">Phone Number *</label>
                    <input
                      name="phone"
                      type="tel"
                      className="field-input"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">Address Line 1 *</label>
                  <input
                    name="address1"
                    type="text"
                    className="field-input"
                    placeholder="House/Flat No., Building Name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">Address Line 2</label>
                  <input
                    name="address2"
                    type="text"
                    className="field-input"
                    placeholder="Street, Area, Locality"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">City *</label>
                    <input
                      name="city"
                      type="text"
                      className="field-input"
                      placeholder="Mumbai"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">State *</label>
                    <input
                      name="state"
                      type="text"
                      className="field-input"
                      placeholder="Maharashtra"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">PIN Code *</label>
                    <input
                      name="pincode"
                      type="text"
                      className="field-input"
                      placeholder="400001"
                    />
                  </div>
                </div>

                <PincodeCheck />

                {customerType === 'B2B' && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)] mb-2">GSTIN (for B2B customers) *</label>
                    <input
                      name="gstin"
                      type="text"
                      className="field-input"
                      placeholder="27ABCDE1234F1Z5"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      15-character GSTIN for business purchases
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Method */}
            <div className="elegant-card hover:-translate-y-0 hover:shadow-[0_1px_2px_rgba(28,25,23,0.04),0_18px_44px_-24px_rgba(28,25,23,0.24)] p-6 sm:p-8">
              <h2 className="font-brand font-semibold text-2xl mb-5 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                Payment Method
              </h2>
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-4 border border-[var(--color-border)] rounded-2xl cursor-pointer hover:border-[var(--color-accent)] transition-colors has-[:checked]:border-[var(--color-accent)] has-[:checked]:bg-gradient-to-br has-[:checked]:from-amber-50/60 has-[:checked]:to-orange-50/40 dark:has-[:checked]:from-amber-900/20 dark:has-[:checked]:to-orange-900/10">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'online'}
                    onChange={() => setPaymentMethod('online')}
                    className="w-5 h-5 text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
                  />
                  <div className="flex-1">
                    <div className="font-semibold text-[var(--color-foreground)]">Online Payment (UPI/Card)</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Pay securely via UPI, Credit/Debit Card, Net Banking
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-4 border border-[var(--color-border)] rounded-2xl cursor-pointer hover:border-[var(--color-accent)] transition-colors has-[:checked]:border-[var(--color-accent)] has-[:checked]:bg-gradient-to-br has-[:checked]:from-amber-50/60 has-[:checked]:to-orange-50/40 dark:has-[:checked]:from-amber-900/20 dark:has-[:checked]:to-orange-900/10">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="w-5 h-5 text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
                  />
                  <div className="flex-1">
                    <div className="font-semibold text-[var(--color-foreground)]">Cash on Delivery</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Pay when you receive your order
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="elegant-card hover:-translate-y-0 hover:shadow-[0_1px_2px_rgba(28,25,23,0.04),0_18px_44px_-24px_rgba(28,25,23,0.24)] p-6 sm:p-8 sticky top-28">
              <h2 className="font-brand font-semibold text-2xl mb-1 text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                Order Summary
              </h2>
              <div className="ornament mb-6" aria-hidden="true" />

              {cartItems.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
                  Your cart is empty.{' '}
                  <Link href="/shop" className="text-[var(--color-accent)] hover:underline">
                    Browse products
                  </Link>
                </p>
              ) : (
                <div className="space-y-4 mb-6">
                  {cartItems.map((item) => (
                    <div key={item.productId} className="flex gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                        <SmartImage
                          src={item.product.images[0]}
                          alt={item.product.name}
                          label={resolveCategoryLabel(item.product)}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium leading-snug mb-1">{item.product.name}</div>
                        <div className="text-xs text-[var(--color-muted)]">
                          Qty: {item.quantity}
                        </div>
                      </div>
                      <div className="text-sm font-semibold">
                        {formatINR(item.product.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {cartItems.length > 0 && catalog !== null && (
                <div className="mb-6">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-muted)]">
                    Have a coupon?
                  </p>
                  <CouponBox subtotal={subtotal} applied={coupon} onChange={handleCouponChange} />
                </div>
              )}

              <div className="space-y-3 mb-6 border-t border-gray-200 dark:border-gray-700 pt-4">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Items ({totalItems}):</span>
                  <span className="font-semibold">{formatINR(subtotal)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400" data-testid="summary-discount">
                    <span>Coupon discount ({coupon?.code}):</span>
                    <span className="font-semibold">−{formatINR(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Shipping:</span>
                  <span className="font-semibold text-green-600">FREE</span>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                  <div className="flex justify-between items-baseline">
                    <span className="font-brand text-lg font-semibold">Total:</span>
                    <span className="font-brand text-2xl font-semibold text-[var(--color-accent)]" data-testid="checkout-total">
                      {formatINR(total)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 text-right mt-1">
                    (inclusive of all taxes)
                  </div>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-md border border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700 p-3 text-sm text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <button type="submit" className="btn-primary w-full" disabled={placing}>
                {placing ? 'Placing order...' : 'Place Order'}
              </button>

              <div className="mt-4 text-xs text-gray-600 dark:text-gray-400 text-center">
                By placing this order, you agree to our{' '}
                <Link href="/terms" className="text-[var(--color-accent)] hover:underline">
                  Terms &amp; Conditions
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
