import type { Metadata } from 'next';
import { PolicyPage } from '@/components/PolicyPage';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'The terms governing your use of the Zainab Jewellers online store and your purchases.',
};

export default function TermsPage() {
  return (
    <PolicyPage
      eyebrow="Legal"
      title="Terms & Conditions"
      intro="By accessing or purchasing from Zainab Jewellers you agree to these terms. Please read them carefully."
      updated="17 December 2026"
      sections={[
        {
          heading: 'Products and Pricing',
          body: (
            <>
              <p>
                All jewellery is described as accurately as possible, including metal purity, weight and
                diamond certification where applicable. Colours and finishes may vary slightly due to
                screen settings and photography lighting.
              </p>
              <p>
                Prices are listed in Indian Rupees and are inclusive of applicable GST. We reserve the
                right to correct pricing errors before an order is confirmed.
              </p>
            </>
          ),
        },
        {
          heading: 'Orders and Payment',
          body: (
            <p>
              An order is confirmed only after payment authorisation (for online payments) or successful
              order placement (for Cash on Delivery, where available). We may cancel an order if an item
              is out of stock, pricing was incorrect, or we suspect misuse. Any amount paid will be
              refunded in full through the original payment method.
            </p>
          ),
        },
        {
          heading: 'Coupons and Promotions',
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>Coupon codes are subject to the terms shown with each offer, including minimum order value and maximum discount.</li>
              <li>Only one coupon may be applied per order; coupons cannot be exchanged for cash.</li>
              <li>Coupons are valid until the expiry date shown and may be withdrawn at our discretion.</li>
            </ul>
          ),
        },
        {
          heading: 'Hallmarking and Certification',
          body: (
            <p>
              Gold jewellery is BIS-hallmarked and diamond pieces are accompanied by certification from
              recognised laboratories, as noted on each product page. Certificate numbers can be verified
              with the issuing laboratory.
            </p>
          ),
        },
        {
          heading: 'Intellectual Property',
          body: (
            <p>
              All content on this website — including photographs, product descriptions, logos and designs
              — belongs to Zainab Jewellers and may not be reproduced without written permission.
            </p>
          ),
        },
        {
          heading: 'Limitation of Liability',
          body: (
            <p>
              Our liability for any claim arising from your purchase is limited to the value of the
              product purchased. Nothing in these terms affects your statutory rights under applicable
              consumer protection laws.
            </p>
          ),
        },
        {
          heading: 'Governing Law',
          body: (
            <p>
              These terms are governed by the laws of India, and disputes are subject to the exclusive
              jurisdiction of the courts where our registered business is located.
            </p>
          ),
        },
      ]}
    />
  );
}
