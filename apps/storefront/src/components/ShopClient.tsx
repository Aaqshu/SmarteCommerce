'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Product } from '@smartecommerce/shared/types';
import { ProductCard } from '@/components/ProductCard';
import { DocumentPlaceholder } from '@/components/DocumentPlaceholder';
import {
  ALL_CATEGORY_SLUG,
  buildCategoryTree,
  flattenCategoryTree,
  pickFeaturedProducts,
  productMatchesCategory,
  resolveCategoryLabel,
  resolveCategoryParam,
  type CategorySummary,
} from '@/lib/catalog';
import { cn } from '@/lib/utils';

const METALS = ['All', 'Gold', 'Platinum', 'Silver', 'Diamond', 'Pearl', 'Ruby', 'Mixed'];
const PRICE_RANGES = [
  { label: 'All', min: 0, max: Infinity },
  { label: 'Under ₹50,000', min: 0, max: 5000000 },
  { label: '₹50,000 - ₹1,00,000', min: 5000000, max: 10000000 },
  { label: 'Above ₹1,00,000', min: 10000000, max: Infinity },
];
const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name: A to Z' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

interface ShopClientProps {
  products: Product[];
  /** Raw `?category=` value from the URL (slug or name). */
  initialCategory?: string;
  /** Raw `?q=` search value from the URL. */
  initialQuery?: string;
}

function matchesQuery(product: Product, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [
    product.name,
    product.description,
    resolveCategoryLabel(product),
    product.metal,
    product.purity ?? '',
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

const radioClass =
  'h-4 w-4 cursor-pointer accent-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]';

function chipClass(active: boolean) {
  return cn(
    'shrink-0 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all',
    active
      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white dark:border-[var(--color-foreground)] dark:bg-[var(--color-foreground)] dark:text-[var(--color-background)]'
      : 'border-[var(--color-border)] bg-white text-[var(--color-secondary)] hover:border-[var(--color-accent)] dark:bg-transparent dark:text-stone-300',
  );
}

export function ShopClient({ products, initialCategory, initialQuery }: ShopClientProps) {
  const categories = useMemo(() => buildCategoryTree(products), [products]);
  const flatCategories = useMemo(() => flattenCategoryTree(categories), [categories]);

  const [selectedCategory, setSelectedCategory] = useState<string>(() =>
    resolveCategoryParam(initialCategory, categories),
  );
  const [selectedMetal, setSelectedMetal] = useState<string>('All');
  const [selectedPriceRange, setSelectedPriceRange] = useState(0);
  const [sortBy, setSortBy] = useState<SortValue>('featured');
  const [query, setQuery] = useState<string>(() => (initialQuery ?? '').trim());

  // Keep the filter in sync when the URL changes (e.g. header / footer category links).
  useEffect(() => {
    if (initialCategory !== undefined) {
      setSelectedCategory(resolveCategoryParam(initialCategory, categories));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCategory]);

  // Keep the search term in sync when the URL changes (e.g. header search).
  useEffect(() => {
    if (initialQuery !== undefined) {
      setQuery(initialQuery.trim());
    }
  }, [initialQuery]);

  const activeNode = useMemo(
    () => flatCategories.find((node) => node.slug === selectedCategory),
    [flatCategories, selectedCategory],
  );
  const activeParent = useMemo(() => {
    if (!activeNode?.parentSlug) return undefined;
    return categories.find((branch) => branch.slug === activeNode.parentSlug);
  }, [activeNode, categories]);
  // The broad category whose subcategory row is shown on mobile.
  const railParent = activeParent ?? (activeNode && activeNode.children ? activeNode : undefined);

  const changeCategory = (categorySlug: string) => {
    setSelectedCategory(categorySlug);
    // Keep the URL shareable without triggering a navigation.
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (categorySlug === ALL_CATEGORY_SLUG) {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', categorySlug);
      }
      window.history.replaceState(null, '', url.toString());
    }
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const trimmed = value.trim();
      if (trimmed) {
        url.searchParams.set('q', trimmed);
      } else {
        url.searchParams.delete('q');
      }
      window.history.replaceState(null, '', url.toString());
    }
  };

  const clearFilters = () => {
    changeCategory(ALL_CATEGORY_SLUG);
    setSelectedMetal('All');
    setSelectedPriceRange(0);
    changeQuery('');
  };

  const featuredOrder = useMemo(() => {
    const ordered = pickFeaturedProducts(products, products.length);
    return new Map(ordered.map((product, index) => [product.id, index]));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const priceRange = PRICE_RANGES[selectedPriceRange];
    const filtered = products.filter((product) => {
      const categoryMatch = productMatchesCategory(product, selectedCategory);
      const metalMatch = selectedMetal === 'All' || product.metal === selectedMetal;
      const priceMatch = product.price >= priceRange.min && product.price <= priceRange.max;
      const queryMatch = matchesQuery(product, query.trim());
      return categoryMatch && metalMatch && priceMatch && queryMatch;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return (featuredOrder.get(a.id) ?? 0) - (featuredOrder.get(b.id) ?? 0);
      }
    });
  }, [products, selectedCategory, selectedMetal, selectedPriceRange, sortBy, featuredOrder, query]);

  const trimmedQuery = query.trim();
  const hasActiveFilters =
    selectedCategory !== ALL_CATEGORY_SLUG ||
    selectedMetal !== 'All' ||
    selectedPriceRange !== 0 ||
    trimmedQuery.length > 0;

  const categoryCount = (categorySlug: string) =>
    categorySlug === ALL_CATEGORY_SLUG
      ? products.length
      : (flatCategories.find((node) => node.slug === categorySlug)?.count ?? 0);

  const headingText = trimmedQuery
    ? `Search: “${trimmedQuery}”`
    : selectedCategory === ALL_CATEGORY_SLUG
      ? 'Shop All Jewellery'
      : activeParent && activeNode
        ? `${activeParent.name} · ${activeNode.name}`
        : (activeNode?.name ?? 'Shop All Jewellery');

  const renderCategoryRadio = (cat: CategorySummary, nested: boolean) => (
    <label
      key={cat.slug}
      className={cn(
        'group flex cursor-pointer items-center justify-between gap-3',
        nested && 'pl-6',
      )}
    >
      <span className="flex items-center gap-3">
        <input
          type="radio"
          name="category"
          checked={selectedCategory === cat.slug}
          onChange={() => changeCategory(cat.slug)}
          data-testid={`shop-category-${cat.slug}`}
          className={radioClass}
        />
        <span
          className={cn(
            'transition-colors group-hover:text-[var(--color-accent)] dark:text-stone-300',
            nested
              ? 'text-[13px] text-[var(--color-muted)]'
              : 'text-sm font-medium text-[var(--color-secondary)]',
          )}
        >
          {cat.name}
        </span>
      </span>
      <span className="text-xs tabular-nums text-[var(--color-muted)]">{cat.count}</span>
    </label>
  );

  return (
    <div className="pb-24">
      {/* Page header */}
      <section className="border-b border-[var(--color-border)] bg-gradient-to-b from-[#FAF7F1] to-[var(--color-background)] dark:from-[#12100E] dark:to-[var(--color-background)]">
        <div className="container mx-auto px-4 py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[0.22em] text-[var(--color-muted)]">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <a href="/" className="transition-colors hover:text-[var(--color-accent)]">
                  Home
                </a>
              </li>
              <li aria-hidden="true">/</li>
              {activeNode && selectedCategory !== ALL_CATEGORY_SLUG ? (
                <>
                  <li>
                    <a href="/shop" className="transition-colors hover:text-[var(--color-accent)]">
                      Shop
                    </a>
                  </li>
                  {activeParent && activeParent.slug !== activeNode.slug && (
                    <>
                      <li aria-hidden="true">/</li>
                      <li>
                        <button
                          type="button"
                          onClick={() => changeCategory(activeParent.slug)}
                          className="uppercase tracking-[0.22em] transition-colors hover:text-[var(--color-accent)]"
                        >
                          {activeParent.name}
                        </button>
                      </li>
                    </>
                  )}
                  <li aria-hidden="true">/</li>
                  <li className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                    {activeNode.name}
                  </li>
                </>
              ) : (
                <li className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">Shop</li>
              )}
            </ol>
          </nav>
          <p className="eyebrow">{activeParent ? activeParent.name : 'The Collection'}</p>
          <h1 className="mt-3 font-serif text-5xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-6xl" data-testid="shop-heading">
            {headingText}
          </h1>
          <p className="mt-4 max-w-xl text-[var(--color-muted)]">
            {trimmedQuery
              ? `${filteredProducts.length} ${filteredProducts.length === 1 ? 'piece matches' : 'pieces match'} your search across our collection.`
              : 'Discover our complete collection — every piece hallmarked, hand-finished and priced with full GST transparency.'}
          </p>
        </div>
      </section>

      {/* Mobile category chips */}
      <div className="border-b border-[var(--color-border)] lg:hidden">
        <div className="container mx-auto space-y-3 px-4 py-4">
          <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => changeCategory(ALL_CATEGORY_SLUG)}
              aria-pressed={selectedCategory === ALL_CATEGORY_SLUG}
              className={chipClass(selectedCategory === ALL_CATEGORY_SLUG)}
            >
              All
              <span className="ml-1.5 opacity-60">{products.length}</span>
            </button>
            {categories.map((branch) => {
              const active =
                selectedCategory === branch.slug ||
                (activeParent !== undefined && activeParent.slug === branch.slug);
              return (
                <button
                  key={branch.slug}
                  type="button"
                  onClick={() => changeCategory(branch.slug)}
                  aria-pressed={active}
                  data-testid={`mobile-chip-${branch.slug}`}
                  className={chipClass(active)}
                >
                  {branch.name}
                  <span className="ml-1.5 opacity-60">{branch.count}</span>
                </button>
              );
            })}
          </div>

          {railParent && (
            <div
              className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              data-testid="shop-subcategory-chips"
            >
              <button
                type="button"
                onClick={() => changeCategory(railParent.slug)}
                aria-pressed={selectedCategory === railParent.slug}
                className={chipClass(selectedCategory === railParent.slug)}
              >
                All {railParent.name}
              </button>
              {(railParent.children ?? []).map((child) => (
                <button
                  key={child.slug}
                  type="button"
                  onClick={() => changeCategory(child.slug)}
                  aria-pressed={selectedCategory === child.slug}
                  data-testid={`mobile-chip-${child.slug}`}
                  className={chipClass(selectedCategory === child.slug)}
                >
                  {child.name}
                  <span className="ml-1.5 opacity-60">{child.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 pt-10">
        <div className="flex flex-col gap-8 md:flex-row lg:gap-10">
          {/* Filters Sidebar */}
          <aside className="hidden w-64 shrink-0 md:block lg:w-72">
            <div className="elegant-card sticky top-24 hover:-translate-y-0 hover:shadow-[0_1px_2px_rgba(28,25,23,0.04),0_10px_28px_-16px_rgba(28,25,23,0.16)] p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                  Refine Selection
                </h2>
              </div>

              {/* Category Filter */}
              <fieldset className="mb-7 border-b border-[var(--color-border)] pb-7">
                <legend className="eyebrow mb-4 text-[var(--color-muted)]">Category</legend>
                <div className="space-y-3">
                  <label className="group flex cursor-pointer items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="category"
                        checked={selectedCategory === ALL_CATEGORY_SLUG}
                        onChange={() => changeCategory(ALL_CATEGORY_SLUG)}
                        data-testid="shop-category-all"
                        className={radioClass}
                      />
                      <span className="text-sm text-[var(--color-secondary)] transition-colors group-hover:text-[var(--color-accent)] dark:text-stone-300">
                        All
                      </span>
                    </span>
                    <span className="text-xs tabular-nums text-[var(--color-muted)]">
                      {products.length}
                    </span>
                  </label>

                  {categories.map((branch) => (
                    <div key={branch.slug} className="space-y-3">
                      {renderCategoryRadio(branch, false)}
                      {(branch.children ?? []).map((child) => renderCategoryRadio(child, true))}
                    </div>
                  ))}
                </div>
              </fieldset>

              {/* Metal Filter */}
              <fieldset className="mb-7 border-b border-[var(--color-border)] pb-7">
                <legend className="eyebrow mb-4 text-[var(--color-muted)]">Metal</legend>
                <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                  {METALS.map((metal) => (
                    <label key={metal} className="group flex cursor-pointer items-center gap-2.5">
                      <input
                        type="radio"
                        name="metal"
                        checked={selectedMetal === metal}
                        onChange={() => setSelectedMetal(metal)}
                        className={radioClass}
                      />
                      <span className="text-sm text-[var(--color-secondary)] transition-colors group-hover:text-[var(--color-accent)] dark:text-stone-300">
                        {metal}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Price Range Filter */}
              <fieldset className="mb-6">
                <legend className="eyebrow mb-4 text-[var(--color-muted)]">Price Range</legend>
                <div className="space-y-3">
                  {PRICE_RANGES.map((range, idx) => (
                    <label key={idx} className="group flex cursor-pointer items-center gap-3">
                      <input
                        type="radio"
                        name="price"
                        checked={selectedPriceRange === idx}
                        onChange={() => setSelectedPriceRange(idx)}
                        className={radioClass}
                      />
                      <span className="text-sm text-[var(--color-secondary)] transition-colors group-hover:text-[var(--color-accent)] dark:text-stone-300">
                        {range.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <button
                type="button"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
                className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-accent)] transition-opacity hover:underline disabled:cursor-default disabled:opacity-40 disabled:no-underline"
              >
                Clear all filters
              </button>
            </div>
          </aside>

          {/* Products Grid */}
          <div className="min-w-0 flex-1">
            {/* Search */}
            <div className="relative mb-6">
              <label htmlFor="shop-search" className="sr-only">
                Search jewellery
              </label>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"
                />
              </svg>
              <input
                id="shop-search"
                type="search"
                value={query}
                onChange={(e) => changeQuery(e.target.value)}
                data-testid="shop-search"
                placeholder="Search by name, metal, category…"
                className="field-input pl-11 pr-11"
                autoComplete="off"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => changeQuery('')}
                  aria-label="Clear search"
                  data-testid="shop-search-clear"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--color-muted)] transition-colors hover:text-[var(--color-primary)] dark:hover:text-[var(--color-foreground)]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Toolbar */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]" aria-live="polite">
                Showing <span className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">{filteredProducts.length}</span> of{' '}
                {products.length} pieces
              </p>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-full border border-[var(--color-border)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-secondary)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] dark:text-stone-300 md:hidden"
                  >
                    Clear filters
                  </button>
                )}
                <label htmlFor="shop-sort" className="sr-only">
                  Sort products
                </label>
                <div className="relative">
                  <select
                    id="shop-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortValue)}
                    className="cursor-pointer appearance-none rounded-full border border-[var(--color-border)] bg-white py-2 pl-4 pr-9 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-secondary)] transition-colors hover:border-[var(--color-accent)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/25 dark:bg-[#181615] dark:text-stone-300"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        Sort: {option.label}
                      </option>
                    ))}
                  </select>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-16 text-center">
                <div className="h-44 w-44">
                  <DocumentPlaceholder
                    label={
                      trimmedQuery
                        ? 'Search'
                        : selectedCategory === ALL_CATEGORY_SLUG
                          ? 'Empty'
                          : (activeNode?.name ?? 'Empty')
                    }
                    decorative
                    className="h-full w-full"
                  />
                </div>
                <p className="mt-6 font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                  No pieces found
                </p>
                <p className="mt-2 max-w-sm text-sm text-[var(--color-muted)]" data-testid="shop-empty">
                  {trimmedQuery
                    ? `We couldn't find anything matching “${trimmedQuery}”. Try a different search term or clear your filters.`
                    : 'Nothing matches your current selection. Try widening the category, metal or price range.'}
                </p>
                <button type="button" onClick={clearFilters} className="btn-primary mt-8">
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
