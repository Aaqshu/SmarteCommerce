import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPage } from '@/components/PolicyPage';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Answers about orders, delivery, returns, payments, coupons and jewellery care.',
};

const FAQS = [
  {
    q: 'How do I know my jewellery is genuine?',
    a: 'Every gold piece is BIS-hallmarked and every diamond piece ships with certification from a recognised laboratory. Purity, weight and HSN details are listed on each product page.',
  },
  {
    q: 'Do you deliver to my PIN code?',
    a: 'We deliver across India. Enter your 6-digit PIN code in the delivery checker on any product page to see availability, estimated delivery time and Cash on Delivery eligibility.',
  },
  {
    q: 'How long does delivery take?',
    a: 'Metro cities usually receive orders within 2 business days and other serviceable PIN codes within 4 business days. All shipments are insured and require a signature on delivery.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We accept UPI, credit and debit cards, net banking and wallets through our secure payment partner, as well as Cash on Delivery for eligible PIN codes.',
  },
  {
    q: 'Can I apply a coupon code?',
    a: 'Yes. Enter your code in the cart or at checkout and click Apply to see the discount instantly. Only one coupon can be used per order, subject to the offer’s minimum order value.',
  },
  {
    q: 'What is your return policy?',
    a: 'Unworn items in original packaging can be returned or exchanged within 15 days of delivery. See our Shipping & Returns page for full details.',
  },
  {
    q: 'How do I care for my jewellery?',
    a: 'Store pieces in the pouch provided, away from moisture and perfume, and wipe gently with a soft cloth after wear. Avoid wearing jewellery while swimming or exercising.',
  },
  {
    q: 'Do you offer GST invoices for business purchases?',
    a: 'Yes. Select Business (B2B) at checkout and enter your GSTIN to receive a GST-compliant invoice.',
  },
];

export default function FaqPage() {
  return (
    <PolicyPage
      eyebrow="Need Help?"
      title="Frequently Asked Questions"
      intro="Quick answers to the questions our customers ask most. Can't find what you're looking for? Reach out through the contact details in the footer."
      sections={[]}
    >
      <div className="space-y-4" data-testid="faq-list">
        {FAQS.map((item) => (
          <details
            key={item.q}
            className="elegant-card hover:-translate-y-0 hover:shadow-none group p-5 sm:p-6"
            data-testid="faq-item"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)] [&::-webkit-details-marker]:hidden">
              <span>{item.q}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                className="h-4 w-4 shrink-0 text-[var(--color-accent)] transition-transform group-open:rotate-180"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <p className="mt-3 leading-relaxed text-[var(--color-secondary)] dark:text-stone-300">{item.a}</p>
          </details>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/shop" className="btn-primary">
          Continue Shopping
        </Link>
      </div>
    </PolicyPage>
  );
}
