'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTenantConfig } from '@/app/providers';
import { useCart } from '@/components/cart-context';
import { useWishlist } from '@/components/wishlist-context';
import { HeartIcon } from '@/components/WishlistButton';
import { cn } from '@/lib/utils';
import { CATEGORY_TREE } from '@/lib/catalog';

function ShoppingBagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
  );
}

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop' },
  { href: '/cart', label: 'Cart' },
];

const NAV_LINK_BASE =
  'relative py-1 text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-200 ' +
  'after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-[var(--color-accent)] after:transition-transform after:duration-300';

function navLinkClass(active: boolean) {
  return cn(
    NAV_LINK_BASE,
    active
      ? 'text-[var(--color-accent)] after:scale-x-100'
      : 'text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:text-[var(--color-accent)] after:scale-x-0 hover:after:scale-x-100',
  );
}

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const config = useTenantConfig();
  const { totalItems } = useCart();
  const { count: wishlistCount } = useWishlist();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    setSearchOpen(false);
    setMenuOpen(false);
  }

  return (
    <>
      <div className="bg-[#1C1917] text-[#E7D9BF]">
        <div className="container mx-auto px-4 py-2 text-center text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.22em]">
          BIS Hallmarked &middot; Insured Shipping &middot; Lifetime Exchange
        </div>
      </div>

      <header className="glass-effect border-b border-[var(--color-border)] sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3 group" aria-label={`${config.name} — Home`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/zainab-logo.png"
                alt=""
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover ring-2 ring-[var(--color-accent)]/30 group-hover:ring-[var(--color-accent)]/60 transition-all duration-300"
              />
              <div className="leading-tight">
                <span className="block font-brand text-2xl sm:text-[1.7rem] font-semibold text-[var(--color-primary)] dark:text-[var(--color-accent)] tracking-tight">
                  {config.name}
                </span>
                <span className="block text-[10px] text-[var(--color-muted)] tracking-[0.22em] uppercase">
                  {config.tagline}
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Primary">
              {NAV_LINKS.slice(0, 2).map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={navLinkClass(active)}
                  >
                    {link.label}
                  </Link>
                );
              })}

              {CATEGORY_TREE.map((branch) => (
                <div key={branch.slug} className="group relative">
                  <Link
                    href={`/shop?category=${branch.slug}`}
                    data-testid={`nav-category-${branch.slug}`}
                    className={cn(navLinkClass(false), 'inline-flex items-center gap-1')}
                  >
                    {branch.name}
                    <ChevronDownIcon className="h-3 w-3 opacity-60 transition-transform duration-200 group-hover:rotate-180" />
                  </Link>
                  <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-4 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <div className="min-w-[220px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[0_18px_40px_-18px_rgba(28,25,23,0.35)]">
                      <Link
                        href={`/shop?category=${branch.slug}`}
                        className="block rounded-xl px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-accent)] transition-colors hover:bg-[#F4F0E8] dark:hover:bg-white/5"
                      >
                        Shop all {branch.name}
                      </Link>
                      <ul className="mt-1 border-t border-[var(--color-border)] pt-1">
                        {branch.children.map((child) => (
                          <li key={child.slug}>
                            <Link
                              href={`/shop?category=${child.slug}`}
                              data-testid={`nav-subcategory-${child.slug}`}
                              className="block rounded-xl px-3 py-2 text-sm text-[var(--color-secondary)] transition-colors hover:bg-[#F4F0E8] hover:text-[var(--color-accent)] dark:text-stone-300 dark:hover:bg-white/5"
                            >
                              {child.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}

              {NAV_LINKS.slice(2).map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={navLinkClass(active)}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <form onSubmit={submitSearch} className="hidden lg:flex items-center" role="search">
                <label htmlFor="header-search" className="sr-only">
                  Search products
                </label>
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                  <input
                    id="header-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search jewellery…"
                    autoComplete="off"
                    data-testid="header-search-input"
                    className="h-10 w-48 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-foreground)] placeholder:text-stone-400 transition-all focus:w-60 focus:border-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[#A16207]/20"
                  />
                </div>
              </form>

              <button
                type="button"
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] dark:text-[var(--color-foreground)] transition-colors hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)]"
                aria-label="Search"
                aria-expanded={searchOpen}
                aria-controls="mobile-search"
                data-testid="header-search-toggle"
                onClick={() => setSearchOpen((open) => !open)}
              >
                <SearchIcon className="w-5 h-5" />
              </button>

              <Link
                href="/wishlist"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] dark:text-[var(--color-foreground)] transition-colors duration-200 hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)]"
                aria-label={`Wishlist, ${wishlistCount} item${wishlistCount === 1 ? '' : 's'}`}
                data-testid="wishlist-link"
              >
                <HeartIcon filled={wishlistCount > 0} className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span
                    data-testid="wishlist-badge"
                    className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-white shadow-md"
                  >
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                href="/cart"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] dark:text-[var(--color-foreground)] transition-colors duration-200 hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)]"
                aria-label={`Cart, ${totalItems} item${totalItems === 1 ? '' : 's'}`}
              >
                <ShoppingBagIcon className="w-5 h-5" />
                {totalItems > 0 && (
                  <span
                    data-testid="cart-badge"
                    className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-white shadow-md"
                  >
                    {totalItems}
                  </span>
                )}
              </Link>

              <button
                type="button"
                className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] dark:text-[var(--color-foreground)] transition-colors hover:text-[var(--color-accent)]"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {searchOpen && (
          <div id="mobile-search" className="lg:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)]">
            <form onSubmit={submitSearch} className="container mx-auto px-4 py-3" role="search">
              <label htmlFor="mobile-search-input" className="sr-only">
                Search products
              </label>
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                <input
                  id="mobile-search-input"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search jewellery…"
                  autoComplete="off"
                  data-testid="mobile-search-input"
                  className="field-input pl-9"
                />
              </div>
            </form>
          </div>
        )}

        <div
          id="mobile-menu"
          hidden={!menuOpen}
          className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)]"
        >
          <nav className="container mx-auto px-4 py-3 flex flex-col" aria-label="Mobile">
            {NAV_LINKS.slice(0, 2).map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'py-3 text-xs font-medium uppercase tracking-[0.18em] border-b border-[var(--color-border)] last:border-b-0 transition-colors',
                    active
                      ? 'text-[var(--color-accent)]'
                      : 'text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:text-[var(--color-accent)]'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            {CATEGORY_TREE.map((branch) => (
              <details key={`${branch.slug}-${pathname ?? ''}`} className="group border-b border-[var(--color-border)]">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-xs font-medium uppercase tracking-[0.18em] text-[var(--color-primary)] transition-colors hover:text-[var(--color-accent)] dark:text-[var(--color-foreground)] [&::-webkit-details-marker]:hidden">
                  {branch.name}
                  <ChevronDownIcon className="h-4 w-4 opacity-60 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <ul className="pb-3 pl-3">
                  <li>
                    <Link
                      href={`/shop?category=${branch.slug}`}
                      data-testid={`mobile-nav-branch-${branch.slug}`}
                      className="block py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-accent)]"
                    >
                      Shop all {branch.name}
                    </Link>
                  </li>
                  {branch.children.map((child) => (
                    <li key={child.slug}>
                      <Link
                        href={`/shop?category=${child.slug}`}
                        data-testid={`mobile-nav-subcategory-${child.slug}`}
                        className="block py-2 text-sm text-[var(--color-secondary)] transition-colors hover:text-[var(--color-accent)] dark:text-stone-300"
                      >
                        {child.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}

            {NAV_LINKS.slice(2).map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'py-3 text-xs font-medium uppercase tracking-[0.18em] border-b border-[var(--color-border)] last:border-b-0 transition-colors',
                    active
                      ? 'text-[var(--color-accent)]'
                      : 'text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:text-[var(--color-accent)]'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/wishlist"
              aria-current={isActive(pathname, '/wishlist') ? 'page' : undefined}
              className={cn(
                'py-3 text-xs font-medium uppercase tracking-[0.18em] border-b border-[var(--color-border)] transition-colors',
                isActive(pathname, '/wishlist')
                  ? 'text-[var(--color-accent)]'
                  : 'text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:text-[var(--color-accent)]'
              )}
            >
              Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
            </Link>
            <Link
              href="/faq"
              className="py-3 text-xs font-medium uppercase tracking-[0.18em] text-[var(--color-primary)] dark:text-[var(--color-foreground)] hover:text-[var(--color-accent)] transition-colors"
            >
              Help &amp; FAQ
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
