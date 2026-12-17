import type { Metadata } from 'next';
import { PolicyPage } from '@/components/PolicyPage';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Zainab Jewellers collects, uses and protects your personal information.',
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="Your trust matters to us. This policy explains what information we collect when you shop with Zainab Jewellers, how we use it, and the choices available to you."
      updated="17 December 2026"
      sections={[
        {
          heading: 'Information We Collect',
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>Contact details you provide at checkout — name, phone number, email address and shipping address.</li>
              <li>Order information such as the pieces purchased, billing details and GSTIN for business orders.</li>
              <li>Delivery preferences and any PIN codes you check for serviceability.</li>
              <li>Basic technical information (device type, browser) used to keep the site secure and reliable.</li>
            </ul>
          ),
        },
        {
          heading: 'How We Use Your Information',
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>To process, pack, ship and deliver your orders and provide order updates.</li>
              <li>To issue invoices, handle returns and respond to customer care requests.</li>
              <li>To prevent fraud and comply with applicable Indian legal and tax requirements.</li>
              <li>To improve our collection and website experience using aggregated, non-identifying insights.</li>
            </ul>
          ),
        },
        {
          heading: 'Sharing of Information',
          body: (
            <p>
              We share only what is necessary with trusted partners — courier companies for delivery,
              payment gateways for secure transactions and service providers who host or support our
              website. We never sell your personal information to third parties.
            </p>
          ),
        },
        {
          heading: 'Data Security',
          body: (
            <p>
              We use industry-standard safeguards, including encrypted connections and restricted access,
              to protect your information. Payment card details are processed directly by our payment
              partner and are never stored on our servers.
            </p>
          ),
        },
        {
          heading: 'Your Rights',
          body: (
            <p>
              You may request access to, correction of, or deletion of your personal information by
              contacting our customer care team. We will respond within a reasonable time, subject to
              records we are required to retain by law.
            </p>
          ),
        },
        {
          heading: 'Contact Us',
          body: (
            <p>
              For any privacy-related questions, write to our customer care team through the contact
              details listed in the footer of this website.
            </p>
          ),
        },
      ]}
    />
  );
}
