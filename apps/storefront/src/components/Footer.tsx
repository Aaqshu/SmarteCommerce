'use client';

import Link from 'next/link';
import { useTenantConfig } from '@/app/providers';
import { CATEGORY_TREE } from '@/lib/catalog';

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.25" cy="6.75" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
    </svg>
  );
}

const QUICK_LINKS = [
  { href: '/shop', label: 'Shop All' },
  { href: '/wishlist', label: 'Wishlist' },
  { href: '/cart', label: 'Cart' },
  { href: '/checkout', label: 'Checkout' },
];

const POLICY_LINKS = [
  { href: '/shipping-returns', label: 'Shipping & Returns' },
  { href: '/faq', label: 'FAQs' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms & Conditions' },
];

export function Footer() {
  const config = useTenantConfig();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-24 bg-[#1C1917] text-[#D6D3D1]">
      <div className="container mx-auto px-4 py-16 md:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5 mb-14">
          <div className="lg:pr-6">
            <h3 className="font-brand text-3xl font-semibold text-white mb-3 tracking-tight">
              {config.name}
            </h3>
            <p className="text-sm leading-relaxed text-[#A8A29E] italic mb-5">
              {config.tagline}
            </p>
            <div className="h-px w-12 bg-[var(--color-accent)]/70" />
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4A238] mb-5">
              Collections
            </h4>
            <ul className="space-y-5 text-sm">
              {CATEGORY_TREE.map((branch) => (
                <li key={branch.slug}>
                  <Link
                    href={`/shop?category=${branch.slug}`}
                    className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D6D3D1] hover:text-white transition-colors duration-200"
                  >
                    {branch.name}
                  </Link>
                  <ul className="mt-2 space-y-1.5 border-l border-white/10 pl-3">
                    {branch.children.map((child) => (
                      <li key={child.slug}>
                        <Link
                          href={`/shop?category=${child.slug}`}
                          className="inline-block text-[13px] text-[#A8A29E] hover:text-white transition-colors duration-200"
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4A238] mb-5">
              Quick Links
            </h4>
            <ul className="space-y-3 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block text-[#D6D3D1] hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="pt-3 mt-3 border-t border-white/10">
                <Link
                  href="/admin"
                  className="inline-block text-[#A8A29E] hover:text-white transition-colors duration-200 opacity-70"
                >
                  Admin
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4A238] mb-5">
              Customer Care
            </h4>
            <ul className="space-y-3 text-sm">
              {POLICY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block text-[#D6D3D1] hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4A238] mb-5">
              Contact
            </h4>
            <div className="text-sm space-y-3">
              {config.ownerName && (
                <p className="text-[#D6D3D1]">
                  <span className="text-[#A8A29E]">Proprietor:</span> {config.ownerName}
                </p>
              )}
              {config.phones?.map((phone) => (
                <p key={phone}>
                  <a
                    href={`tel:+91${phone}`}
                    className="inline-flex items-center gap-2.5 text-[#D6D3D1] hover:text-white transition-colors duration-200"
                  >
                    <PhoneIcon className="h-4 w-4 shrink-0 text-[#D4A238]" />
                    +91 {phone}
                  </a>
                </p>
              ))}
              {config.instagram && (
                <p>
                  <a
                    href={`https://instagram.com/${config.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 text-[#D6D3D1] hover:text-white transition-colors duration-200"
                  >
                    <InstagramIcon className="h-4 w-4 shrink-0 text-[#D4A238]" />
                    @{config.instagram}
                  </a>
                </p>
              )}
              {config.address && (
                <p className="flex items-start gap-2.5 leading-relaxed text-[#D6D3D1]">
                  <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A238]" />
                  <span>{config.address}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-[#78716C] text-xs">
          <p>&copy; {currentYear} {config.name}. All rights reserved.</p>
          <p className="tracking-[0.18em] uppercase text-[10px]">Powered by SmarteCommerce</p>
        </div>
      </div>
    </footer>
  );
}
