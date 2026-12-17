import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPage } from '@/components/PolicyPage';

export const metadata: Metadata = {
  title: 'Shipping & Returns',
  description: 'Delivery timelines, insured shipping and our 15-day return and exchange policy.',
};

export default function ShippingReturnsPage() {
  return (
    <PolicyPage
      eyebrow="Customer Care"
      title="Shipping & Returns"
      intro="Every piece is packed with care, fully insured in transit, and delivered free across India. Here is everything you need to know."
      updated="17 December 2026"
      sections={[
        {
          heading: 'Shipping',
          body: (
            <>
              <ul className="list-disc space-y-2 pl-5">
                <li>Complimentary insured shipping on all orders across India.</li>
                <li>Metro cities typically receive orders in 2 business days; other serviceable PIN codes in 4 business days.</li>
                <li>Orders are dispatched in tamper-proof packaging with signature required on delivery.</li>
                <li>You can check delivery availability and estimated dates on any product page using the PIN code checker.</li>
              </ul>
              <p>
                Use the delivery checker on a <Link href="/shop" className="text-[var(--color-accent)] underline-offset-2 hover:underline">product page</Link> to confirm serviceability for your PIN code.
              </p>
            </>
          ),
        },
        {
          heading: 'Returns & Exchanges',
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>Return or exchange requests are accepted within 15 days of delivery.</li>
              <li>Items must be unworn, with original packaging, certificates and tags intact.</li>
              <li>Custom-made and personalised pieces are not eligible for return unless damaged or defective.</li>
              <li>Refunds are processed to the original payment method within 7–10 business days of quality inspection.</li>
            </ul>
          ),
        },
        {
          heading: 'Damaged or Incorrect Items',
          body: (
            <p>
              If your order arrives damaged or you receive the wrong item, contact our customer care team
              within 48 hours of delivery with photographs of the packaging and product. We will arrange a
              free replacement or a full refund.
            </p>
          ),
        },
        {
          heading: 'Lifetime Exchange',
          body: (
            <p>
              Gold jewellery purchased from us can be exchanged for its prevailing metal value at any
              time, subject to verification of the hallmark and invoice. Making charges apply on new
              purchases.
            </p>
          ),
        },
      ]}
    />
  );
}
