import Link from 'next/link';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import { ProductCard } from '@/components/ProductCard';
import { DocumentPlaceholder } from '@/components/DocumentPlaceholder';
import { SmartImage } from '@/components/SmartImage';
import { fetchProducts } from '@/lib/api';
import {
  buildCategoryTree,
  pickFeaturedProducts,
  resolveCategoryLabel,
} from '@/lib/catalog';

function SparklesIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
    </svg>
  );
}

function HandThumbUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5.047 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z" />
    </svg>
  );
}

function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
    </svg>
  );
}

const TRUST_POINTS = ['Hallmark Certified', 'Master Artisans', 'Transparent GST Pricing'];

export default async function HomePage() {
  // Fetch from API with fallback to demo data
  const apiProducts = await fetchProducts();
  const allProducts = apiProducts.length > 0 ? apiProducts : DEMO_PRODUCTS;
  const categories = buildCategoryTree(allProducts);
  const featuredProducts = pickFeaturedProducts(allProducts, 4);
  const heroProduct = featuredProducts[0];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--color-border)] bg-gradient-to-b from-[#FAF7F1] via-[#FAF9F7] to-[#F4F0E8] dark:from-[#12100E] dark:via-[#0C0A09] dark:to-[#141110]">
        {/* Soft gold glow + decorative rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_75%_35%,rgba(161,98,7,0.14),transparent_70%),radial-gradient(45%_45%_at_10%_85%,rgba(212,162,56,0.10),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 top-1/2 hidden h-[560px] w-[560px] -translate-y-1/2 rounded-full border border-[var(--color-accent)]/20 lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 hidden h-[400px] w-[400px] -translate-y-1/2 rounded-full border border-[var(--color-accent)]/15 lg:block"
        />

        <div className="container relative z-10 mx-auto px-4 py-20 md:py-28">
          <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
            <div className="text-center lg:text-left fade-in">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-white/70 px-4 py-2 backdrop-blur-sm dark:bg-white/5">
                <SparklesIcon className="h-4 w-4 text-[var(--color-accent)]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                  Handcrafted Excellence
                </span>
              </div>

              <h1 className="mt-7 font-serif text-6xl font-semibold leading-[0.95] tracking-tight text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-7xl lg:text-[5.5rem]">
                Zainab
                <br />
                Jewellers
              </h1>
              <p className="mt-4 font-serif text-2xl italic text-[var(--color-accent)] md:text-3xl lg:text-4xl">
                Timeless Luxury
              </p>

              <div className="ornament mt-7 lg:justify-start">
                <span aria-hidden="true" className="text-[10px]">◆</span>
              </div>

              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[var(--color-secondary)] dark:text-stone-300 md:text-lg lg:mx-0">
                Discover our exquisite collection of handcrafted jewellery. Each piece tells a story
                of tradition, elegance, and unparalleled craftsmanship.
              </p>

              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
                <Link href="/shop" className="btn-primary">
                  Explore Collection
                  <ArrowIcon className="h-4 w-4" />
                </Link>
                <Link href="#categories" className="btn-secondary">
                  Browse Categories
                </Link>
              </div>

              <ul className="mt-12 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 lg:justify-start">
                {TRUST_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--color-muted)]"
                  >
                    <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[var(--color-accent)]" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            {/* Hero feature card */}
            {heroProduct && (
              <div className="relative mx-auto w-full max-w-sm fade-in-up fade-in-delay-1 lg:max-w-md">
                <div className="doc-tile relative overflow-hidden p-4">
                  <Link href={`/product/${heroProduct.slug}`} className="group block">
                    <SmartImage
                      src={heroProduct.images[0]}
                      alt={heroProduct.name}
                      label={resolveCategoryLabel(heroProduct)}
                      loading="eager"
                      className="aspect-square rounded-[18px]"
                      imageClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="flex items-end justify-between gap-4 px-2 pb-1 pt-5">
                      <div className="min-w-0">
                        <p className="eyebrow text-[var(--color-muted)]">
                          {resolveCategoryLabel(heroProduct)}
                        </p>
                        <h2 className="mt-1 truncate font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                          {heroProduct.name}
                        </h2>
                      </div>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white transition-transform duration-300 group-hover:translate-x-1 dark:bg-[var(--color-foreground)] dark:text-[var(--color-background)]">
                        <ArrowIcon className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                </div>
                <div
                  aria-hidden="true"
                  className="absolute -left-5 -top-5 -z-10 h-24 w-24 rounded-full border border-[var(--color-accent)]/30"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Shop by Category — document-card tiles */}
      <section id="categories" className="relative scroll-mt-24 overflow-hidden bg-[#F2F0EC] py-24 dark:bg-[#100F0E]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_0%,rgba(255,255,255,0.9),transparent_70%)] dark:bg-[radial-gradient(50%_40%_at_50%_0%,rgba(212,162,56,0.06),transparent_70%)]"
        />
        <div className="container relative mx-auto px-4">
          <div className="mb-14 text-center md:mb-16">
            <p className="eyebrow">Curated Collections</p>
            <h2 className="mt-3 font-serif text-4xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-5xl">
              Shop by Category
            </h2>
            <div className="ornament mt-5">
              <span aria-hidden="true" className="text-[10px]">◆</span>
            </div>
            <p className="mx-auto mt-5 max-w-md text-[var(--color-muted)]">
              Three houses of jewellery — Men, Women &amp; Kids — each with its own curated sub-collections
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {categories.map((category, index) => (
              <article
                key={category.slug}
                className="doc-tile flex flex-col p-3 sm:p-4 fade-in-up"
                style={{ animationDelay: `${index * 70}ms` }}
                data-testid={`home-category-${category.slug}`}
              >
                <Link
                  href={`/shop?category=${category.slug}`}
                  aria-label={`${category.name} — ${category.count} ${category.count === 1 ? 'piece' : 'pieces'}`}
                  className="group block"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-b from-[#FBFAF8] to-[#EDEBE7] dark:from-[#1F1C1A] dark:to-[#131110]">
                    <div className="h-[82%] w-auto aspect-square transition-transform duration-500 ease-out group-hover:-rotate-2 group-hover:scale-[1.06]">
                      <DocumentPlaceholder label={category.name} decorative className="h-full w-full" />
                    </div>
                    <span className="absolute right-3 top-3 rounded-full bg-white/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)] shadow-sm backdrop-blur-sm dark:bg-[#1C1917]/80 dark:text-[var(--color-foreground)]">
                      {category.count} {category.count === 1 ? 'piece' : 'pieces'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-1.5 pb-1 pt-4 sm:px-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-2xl font-semibold text-[var(--color-primary)] transition-colors group-hover:text-[var(--color-accent)] dark:text-[var(--color-foreground)] sm:text-3xl">
                        {category.name}
                      </h3>
                      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--color-muted)]">
                        {category.children?.length ?? 0} sub-collections
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-primary)] transition-all duration-300 group-hover:border-[var(--color-accent)] group-hover:bg-[var(--color-accent)] group-hover:text-white dark:text-[var(--color-foreground)] sm:h-10 sm:w-10"
                    >
                      <ArrowIcon className="h-4 w-4" />
                    </span>
                  </div>
                </Link>

                <ul className="mt-3 flex flex-wrap gap-2 border-t border-[var(--color-border)] px-1.5 pb-1 pt-4 sm:px-2">
                  {(category.children ?? []).map((child) => (
                    <li key={child.slug}>
                      <Link
                        href={`/shop?category=${child.slug}`}
                        data-testid={`home-subcategory-${child.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-white/70 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--color-secondary)] transition-colors duration-200 hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] dark:bg-white/5 dark:text-stone-300 dark:hover:text-[var(--color-accent)]"
                      >
                        {child.name}
                        <span className="text-[10px] tabular-nums text-[var(--color-muted)]">{child.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="mb-14 text-center md:mb-16">
            <p className="eyebrow">Handpicked for You</p>
            <h2 className="mt-3 font-serif text-4xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-5xl">
              Signature Collection
            </h2>
            <div className="ornament mt-5">
              <span aria-hidden="true" className="text-[10px]">◆</span>
            </div>
            <p className="mt-5 text-[var(--color-muted)]">Our most coveted pieces</p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="mt-16 text-center">
            <Link href="/shop" className="btn-secondary">
              View All Products
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="container mx-auto px-4 pb-24">
        <div className="relative overflow-hidden rounded-[32px] bg-[#1C1917] px-6 py-16 text-white md:px-14 md:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(212,162,56,0.18),transparent_70%)]"
          />
          <div className="relative">
            <div className="mb-14 text-center md:mb-16">
              <p className="eyebrow !text-[#D4A238]">The Zainab Promise</p>
              <h2 className="mt-3 font-serif text-4xl font-semibold md:text-5xl">
                Why Choose Zainab Jewellers
              </h2>
              <div className="ornament mt-5 !text-[#D4A238]">
                <span aria-hidden="true" className="text-[10px]">◆</span>
              </div>
              <p className="mt-5 text-stone-400">Commitment to excellence in every detail</p>
            </div>
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {[
                {
                  icon: <SparklesIcon className="h-7 w-7" />,
                  title: 'Premium Quality',
                  text: 'Certified gold, diamond, and precious stones with hallmark guarantee',
                },
                {
                  icon: <HandThumbUpIcon className="h-7 w-7" />,
                  title: 'Handcrafted Excellence',
                  text: 'Each piece is meticulously crafted by master artisans',
                },
                {
                  icon: <ShieldCheckIcon className="h-7 w-7" />,
                  title: 'Secure Shopping',
                  text: 'Safe payment options with full transparency on GST and pricing',
                },
              ].map((item, index) => (
                <div
                  key={item.title}
                  className="group relative text-center md:px-4"
                >
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 hidden h-20 w-px -translate-y-1/2 bg-white/10 md:block"
                    />
                  )}
                  <div className="mx-auto mb-6 inline-flex h-16 w-16 items-center justify-center rounded-full border border-[#D4A238]/40 bg-[#D4A238]/10 text-[#D4A238] transition-transform duration-300 group-hover:scale-110">
                    {item.icon}
                  </div>
                  <h3 className="mb-3 font-serif text-2xl font-semibold">{item.title}</h3>
                  <p className="mx-auto max-w-xs leading-relaxed text-stone-400">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
