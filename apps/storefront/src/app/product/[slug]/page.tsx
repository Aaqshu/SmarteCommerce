import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import type { Product } from '@smartecommerce/shared/types';
import { formatINR, calculateGST } from '@/lib/utils';
import { UNCATEGORIZED, resolveCategoryLabel, resolveCategoryPath } from '@/lib/catalog';
import { AddToCartButton } from '@/components/AddToCartButton';
import { ProductGallery } from '@/components/ProductGallery';
import { ProductCard } from '@/components/ProductCard';
import { ProductReviews } from '@/components/ProductReviews';
import { PincodeCheck } from '@/components/PincodeCheck';
import { WishlistButton } from '@/components/WishlistButton';
import { fetchProduct, fetchProducts } from '@/lib/api';

function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
      />
    </svg>
  );
}

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return DEMO_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

async function resolveProduct(slug: string): Promise<Product | null> {
  // Try API first, fallback to DEMO_PRODUCTS
  const product = await fetchProduct(slug);
  if (product) return product;
  return DEMO_PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await resolveProduct(slug);
  if (!product) {
    return { title: 'Product Not Found' };
  }

  const categoryLabel = resolveCategoryLabel(product);
  const rawDescription =
    product.description && product.description.trim().length > 0
      ? product.description.trim()
      : `${product.name}${categoryLabel !== UNCATEGORIZED ? ` — ${categoryLabel}` : ''} at Zainab Jewellers. BIS-hallmarked gold and certified diamonds with free insured shipping across India.`;
  const description = rawDescription.length > 160 ? `${rawDescription.slice(0, 157).trimEnd()}…` : rawDescription;
  const image = product.images[0];
  const canonical = `/product/${product.slug}`;

  return {
    title: product.name,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title: product.name,
      description,
      url: canonical,
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  const product = await resolveProduct(slug);

  if (!product) {
    notFound();
  }

  const gst = calculateGST(product.price, product.gstRate);
  const ratingCount = product.ratingCount ?? product.reviews.length;
  const avgRating =
    product.ratingAverage ??
    (product.reviews.length > 0
      ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
      : 0);
  const categoryPath = resolveCategoryPath(product);
  const categoryLabel = resolveCategoryLabel(product);
  const categorySlug = categoryPath?.slug ?? null;
  const categoryHref = categorySlug ? `/shop?category=${categorySlug}` : '/shop';
  const parentName = categoryPath?.parentSlug ? categoryPath.parentName : undefined;
  const parentSlug = categoryPath?.parentSlug;
  const parentHref = parentSlug ? `/shop?category=${parentSlug}` : null;

  // Similar products: same subcategory first, then same metal, excluding this piece
  const allProducts = await fetchProducts();
  const catalogProducts = allProducts.length > 0 ? allProducts : DEMO_PRODUCTS;
  const others = catalogProducts.filter((p) => p.id !== product.id && p.slug !== product.slug);
  const sameCategory = (p: Product) =>
    categorySlug !== null && resolveCategoryPath(p)?.slug === categorySlug;
  const similarProducts = [
    ...others.filter(sameCategory),
    ...others.filter((p) => !sameCategory(p) && p.metal === product.metal),
  ].slice(0, 4);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100';
  const productUrl = `${siteUrl.replace(/\/$/, '')}/product/${product.slug}`;
  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description:
      product.description && product.description.trim().length > 0
        ? product.description
        : product.name,
    sku: product.id,
    ...(product.images.length > 0 ? { image: product.images } : {}),
    ...(categoryLabel !== UNCATEGORIZED ? { category: categoryLabel.replace(' · ', ' > ') } : {}),
    brand: { '@type': 'Brand', name: 'Zainab Jewellers' },
    ...(product.metal ? { material: product.metal } : {}),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'INR',
      price: (product.price / 100).toFixed(2),
      availability:
        product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'Zainab Jewellers' },
    },
    ...(ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(avgRating.toFixed(2)),
            reviewCount: ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
  const jsonLd = JSON.stringify(productJsonLd).replace(/</g, '\\u003c');

  const specs: Array<{ label: string; value: ReactNode }> = [
    { label: 'Metal', value: product.metal },
  ];
  if (product.purity) specs.push({ label: 'Purity', value: product.purity });
  if (product.weight) specs.push({ label: 'Weight', value: `${product.weight}g` });
  specs.push({ label: 'HSN Code', value: product.hsnCode });
  specs.push({
    label: 'Availability',
    value: (
      <span className={product.stock > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
      </span>
    ),
  });

  return (
    <div className="pb-24">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <div className="container mx-auto px-4 pt-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8 text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--color-muted)]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="transition-colors hover:text-[var(--color-accent)]">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/shop" className="transition-colors hover:text-[var(--color-accent)]">
                Shop
              </Link>
            </li>
            {parentName && parentHref && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={parentHref} className="transition-colors hover:text-[var(--color-accent)]">
                    {parentName}
                  </Link>
                </li>
              </>
            )}
            {categoryPath && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={categoryHref} className="transition-colors hover:text-[var(--color-accent)]">
                    {categoryPath.name}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li className="truncate text-[var(--color-primary)] dark:text-[var(--color-foreground)]" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Product Images */}
          <ProductGallery images={product.images} name={product.name} category={categoryPath?.name ?? categoryLabel} />

          {/* Product Details */}
          <div className="fade-in">
            {categoryLabel !== UNCATEGORIZED ? (
              <Link
                href={categoryHref}
                className="eyebrow inline-flex items-center gap-2 transition-colors hover:underline"
              >
                {categoryLabel}
              </Link>
            ) : (
              <span className="eyebrow">Jewellery</span>
            )}
            <h1 className="mb-5 mt-2 font-serif text-4xl font-semibold leading-tight text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-5xl">
              {product.name}
            </h1>

            <div className="mb-8 flex items-center gap-3" data-testid="pdp-rating">
              {ratingCount > 0 ? (
                <>
                  <div className="flex gap-1" aria-label={`Rated ${avgRating.toFixed(1)} out of 5`}>
                    {[...Array(5)].map((_, i) => (
                      <StarIcon
                        key={i}
                        filled={i < Math.round(avgRating)}
                        className={`h-4 w-4 ${
                          i < Math.round(avgRating) ? 'text-[var(--color-accent)]' : 'text-stone-300 dark:text-stone-600'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-[var(--color-muted)]">
                    {avgRating.toFixed(1)} · ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                  </span>
                </>
              ) : (
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--color-muted)]">
                  New arrival · Be the first to review
                </span>
              )}
            </div>

            <div className="mb-8 rounded-2xl border border-[#EFE3CE] bg-gradient-to-br from-[#FBF6EC] to-[#F6F3EE] p-6 dark:border-[#3A3223] dark:from-[#1E1913] dark:to-[#171513] md:p-7">
              <div className="mb-4 flex flex-wrap items-baseline gap-3">
                <span className="font-serif text-4xl font-semibold text-[var(--color-accent)]">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price && (
                  <>
                    <span className="text-sm text-[var(--color-muted)] line-through">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white" data-testid="pdp-discount">
                      {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% off
                    </span>
                  </>
                )}
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-muted)]">
                  incl. {product.gstRate}% GST
                </span>
              </div>
              <div className="space-y-1.5 text-sm text-[var(--color-secondary)] dark:text-stone-300">
                <div className="flex justify-between">
                  <span>Taxable value</span>
                  <span className="font-medium tabular-nums">{formatINR(gst.taxableValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({product.gstRate}%)</span>
                  <span className="font-medium tabular-nums">{formatINR(gst.gstAmount)}</span>
                </div>
              </div>
            </div>

            <dl className="mb-8 grid grid-cols-1 gap-x-8 gap-y-0 border-y border-[var(--color-border)] py-2 text-sm sm:grid-cols-2">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-4 border-b border-[var(--color-border)]/60 py-3 last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
                    {spec.label}
                  </dt>
                  <dd className="font-medium text-[var(--color-foreground)]">{spec.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mb-8">
              <h2 className="mb-2 font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                Description
              </h2>
              <p className="leading-relaxed text-[var(--color-secondary)] dark:text-stone-300">
                {product.description && product.description.trim().length > 0
                  ? product.description
                  : 'A detailed description for this piece is coming soon. Contact us in store for full specifications.'}
              </p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="flex-1">
                <AddToCartButton productId={product.id} stock={product.stock} />
              </div>
              <WishlistButton productId={product.id} />
            </div>

            <PincodeCheck className="mt-6" />
          </div>
        </div>

        {/* Reviews */}
        <ProductReviews productId={product.id} />

        {/* Similar products */}
        {similarProducts.length > 0 && (
          <section className="mt-24 border-t border-[var(--color-border)] pt-16" data-testid="similar-products">
            <p className="eyebrow">Complete the Look</p>
            <h2 className="mb-10 mt-2 font-serif text-4xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {similarProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
