import type { Product } from '@smartecommerce/shared/types';

export interface CategoryLeaf {
  name: string;
  slug: string;
}

export interface CategoryBranch extends CategoryLeaf {
  children: ReadonlyArray<CategoryLeaf>;
}

/** Broad parent categories and their subcategories (mirrors the API Categories table). */
export const CATEGORY_TREE: ReadonlyArray<CategoryBranch> = [
  {
    name: 'Men',
    slug: 'men',
    children: [
      { name: 'Chains', slug: 'men-chains' },
      { name: 'Bracelets', slug: 'men-bracelets' },
      { name: 'Rings', slug: 'men-rings' },
    ],
  },
  {
    name: 'Women',
    slug: 'women',
    children: [
      { name: 'Necklaces', slug: 'women-necklaces' },
      { name: 'Rings', slug: 'women-rings' },
      { name: 'Chains', slug: 'women-chains' },
      { name: 'Earrings', slug: 'women-earrings' },
      { name: 'Longhar', slug: 'women-longhar' },
      { name: 'Moti Necklace', slug: 'women-moti-necklace' },
      { name: 'Choker', slug: 'women-choker' },
      { name: 'Tika', slug: 'women-tika' },
      { name: 'Chapka', slug: 'women-chapka' },
    ],
  },
  {
    name: 'Kids',
    slug: 'kids',
    children: [
      { name: 'Bangles', slug: 'kids-bangles' },
      { name: 'Kada', slug: 'kids-kada' },
      { name: 'Bracelets', slug: 'kids-bracelets' },
      { name: 'Rings', slug: 'kids-rings' },
      { name: 'Lockets', slug: 'kids-lockets' },
    ],
  },
];

/** Legacy flat collection slugs mapped onto their new hierarchical home. */
export const LEGACY_CATEGORY_ALIASES: Readonly<Record<string, string>> = {
  rings: 'women-rings',
  necklaces: 'women-necklaces',
  earrings: 'women-earrings',
  bracelets: 'men-bracelets',
  bangles: 'kids-bangles',
  chains: 'women-chains',
};

export interface CategoryNode {
  name: string;
  slug: string;
  parentName?: string;
  parentSlug?: string;
}

export interface CategorySummary {
  name: string;
  slug: string;
  count: number;
  parentName?: string;
  parentSlug?: string;
  children?: CategorySummary[];
}

export const UNCATEGORIZED = 'Uncategorized';
export const ALL_CATEGORY_SLUG = 'all';

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildCategoryIndex(): Map<string, CategoryNode> {
  const index = new Map<string, CategoryNode>();
  for (const branch of CATEGORY_TREE) {
    index.set(branch.slug, {
      name: branch.name,
      slug: branch.slug,
      parentName: branch.name,
      parentSlug: branch.slug,
    });
    for (const child of branch.children) {
      index.set(child.slug, {
        name: child.name,
        slug: child.slug,
        parentName: branch.name,
        parentSlug: branch.slug,
      });
    }
  }
  return index;
}

const CATEGORY_INDEX = buildCategoryIndex();

/** Every parent and child category node, in tree order. */
export const ALL_CATEGORY_NODES: ReadonlyArray<CategoryNode> = Array.from(
  CATEGORY_INDEX.values(),
);

/** Flat list of subcategory leaves (parent info included). */
export const CATEGORY_LEAVES: ReadonlyArray<Required<CategoryNode>> = CATEGORY_TREE.flatMap(
  (branch) =>
    branch.children.map((child) => ({
      name: child.name,
      slug: child.slug,
      parentName: branch.name,
      parentSlug: branch.slug,
    })),
);

/** Product name keywords mapped to the default subcategory slug. */
const CATEGORY_KEYWORDS: ReadonlyArray<[RegExp, string]> = [
  [/earring|stud|hoop|jhumka|\bdrop\b/i, 'women-earrings'],
  [/longhar|long\s*har/i, 'women-longhar'],
  [/moti|pearl\s*necklace/i, 'women-moti-necklace'],
  [/choker/i, 'women-choker'],
  [/tika|tikka|maang/i, 'women-tika'],
  [/chapka/i, 'women-chapka'],
  [/locket/i, 'kids-lockets'],
  [/kada/i, 'kids-kada'],
  [/bangle/i, 'kids-bangles'],
  [/anklet/i, 'kids-bracelets'],
  [/chain/i, 'women-chains'],
  [/pendant|necklace|mangalsutra/i, 'women-necklaces'],
  [/bracelet|cuff/i, 'men-bracelets'],
  [/\bring\b/i, 'women-rings'],
];

/** Best-effort category guess from a product name when the seller left it uncategorised. */
export function inferCategory(name: string): CategoryNode | null {
  for (const [pattern, slug] of CATEGORY_KEYWORDS) {
    if (pattern.test(name)) {
      return CATEGORY_INDEX.get(slug) ?? null;
    }
  }
  return null;
}

/** Infer only the subcategory display name (kept for simple labels). */
export function inferCategoryName(name: string): string | null {
  return inferCategory(name)?.name ?? null;
}

type CategoryProduct = Pick<Product, 'name' | 'category'> &
  Partial<Pick<Product, 'categorySlug' | 'parentCategory' | 'parentCategorySlug'>>;

function parentFields(product: CategoryProduct): { parentName?: string; parentSlug?: string } {
  const parentName = (product.parentCategory ?? '').trim() || undefined;
  const parentSlug = (product.parentCategorySlug ?? '').trim() || (parentName ? slugify(parentName) : undefined);
  return { parentName, parentSlug };
}

/**
 * Full category path for a product: assigned category (by slug, then name),
 * otherwise inferred from the product name, otherwise null.
 */
export function resolveCategoryPath(product: CategoryProduct): CategoryNode | null {
  const { parentName, parentSlug } = parentFields(product);

  const rawSlug = (product.categorySlug ?? '').trim().toLowerCase();
  if (rawSlug) {
    const direct = CATEGORY_INDEX.get(rawSlug);
    if (direct) return direct;
    const aliased = LEGACY_CATEGORY_ALIASES[rawSlug];
    if (aliased) return CATEGORY_INDEX.get(aliased) ?? null;
  }

  const rawName = (product.category ?? '').trim();
  const hasAssignedName = rawName.length > 0 && rawName.toLowerCase() !== UNCATEGORIZED.toLowerCase();

  if (hasAssignedName) {
    const byName = Array.from(CATEGORY_INDEX.values()).filter(
      (node) => node.name.toLowerCase() === rawName.toLowerCase(),
    );
    if (byName.length === 1) return byName[0];
    if (byName.length > 1) {
      const narrowed = byName.find(
        (node) =>
          (parentSlug && node.parentSlug === parentSlug) ||
          (parentName && node.parentName?.toLowerCase() === parentName.toLowerCase()),
      );
      if (narrowed) return narrowed;
      const aliasSlug = LEGACY_CATEGORY_ALIASES[slugify(rawName)];
      if (aliasSlug) return CATEGORY_INDEX.get(aliasSlug) ?? byName[0];
      return byName[0];
    }

    const aliasSlug = LEGACY_CATEGORY_ALIASES[slugify(rawName)];
    if (aliasSlug) return CATEGORY_INDEX.get(aliasSlug) ?? null;

    if (rawSlug) {
      return { name: rawName, slug: rawSlug, parentName, parentSlug };
    }
    return { name: rawName, slug: slugify(rawName), parentName, parentSlug };
  }

  return inferCategory(product.name ?? '');
}

/** Subcategory name shown on cards and cart lines. */
export function resolveCategoryName(product: CategoryProduct): string {
  return resolveCategoryPath(product)?.name ?? UNCATEGORIZED;
}

/** Display path such as "Women · Rings", or "Uncategorized". */
export function resolveCategoryLabel(product: CategoryProduct): string {
  const path = resolveCategoryPath(product);
  if (!path) return UNCATEGORIZED;
  if (path.parentName && path.parentName !== path.name) return `${path.parentName} · ${path.name}`;
  return path.name;
}

/**
 * Builds the category tree shown in navigation/filters, always including every
 * broad category and subcategory (with live piece counts).
 */
export function buildCategoryTree(
  products: Product[],
  base: ReadonlyArray<CategoryBranch> = CATEGORY_TREE,
): CategorySummary[] {
  const tree: CategorySummary[] = base.map((branch) => ({
    name: branch.name,
    slug: branch.slug,
    count: 0,
    children: branch.children.map((child) => ({
      name: child.name,
      slug: child.slug,
      count: 0,
      parentName: branch.name,
      parentSlug: branch.slug,
    })),
  }));
  const directCounts = new Map<string, number>();

  for (const product of products) {
    const path = resolveCategoryPath(product);
    if (!path) continue;

    const branch = tree.find((node) => node.slug === path.parentSlug);
    if (branch) {
      if (path.slug === branch.slug) {
        directCounts.set(branch.slug, (directCounts.get(branch.slug) ?? 0) + 1);
        continue;
      }
      let child = branch.children?.find((node) => node.slug === path.slug);
      if (!child && branch.children) {
        child = {
          name: path.name,
          slug: path.slug,
          count: 0,
          parentName: branch.name,
          parentSlug: branch.slug,
        };
        branch.children.push(child);
      }
      if (child) {
        child.count += 1;
        continue;
      }
    }

    const existing = tree.find((node) => node.slug === path.slug);
    if (existing) {
      existing.count += 1;
    } else {
      tree.push({ name: path.name, slug: path.slug, count: 1, children: [] });
    }
  }

  for (const branch of tree) {
    if (!branch.children || branch.children.length === 0) continue;
    const childTotal = branch.children.reduce((sum, child) => sum + child.count, 0);
    branch.count = childTotal + (directCounts.get(branch.slug) ?? 0);
  }
  return tree;
}

/** Flattens a category tree into parent + child summaries in display order. */
export function flattenCategoryTree(tree: CategorySummary[]): CategorySummary[] {
  return tree.flatMap((branch) => [branch, ...(branch.children ?? [])]);
}

/** Resolves a `?category=` query value (slug, name or legacy slug) to a canonical slug, or "all". */
export function resolveCategoryParam(
  param: string | undefined | null,
  tree: CategorySummary[],
): string {
  const raw = (param ?? '').trim();
  if (!raw) return ALL_CATEGORY_SLUG;
  if (raw.toLowerCase() === ALL_CATEGORY_SLUG) return ALL_CATEGORY_SLUG;
  const slug = slugify(raw);
  const nodes = flattenCategoryTree(tree);
  if (nodes.some((node) => node.slug === slug)) return slug;
  const aliased = LEGACY_CATEGORY_ALIASES[slug];
  if (aliased) {
    const aliasTarget = CATEGORY_INDEX.get(aliased);
    if (aliasTarget) return aliasTarget.slug;
  }
  const byName = nodes.find((node) => node.name.toLowerCase() === raw.toLowerCase());
  return byName ? byName.slug : ALL_CATEGORY_SLUG;
}

/** True when the product belongs to the selected category slug (parent matches all its children). */
export function productMatchesCategory(product: Product, filterSlug: string): boolean {
  if (!filterSlug || filterSlug === ALL_CATEGORY_SLUG) return true;
  const path = resolveCategoryPath(product);
  if (!path) return false;
  return path.slug === filterSlug || path.parentSlug === filterSlug;
}

/** Counts products matching a category filter slug. */
export function countProductsInCategory(products: Product[], filterSlug: string): number {
  return products.filter((product) => productMatchesCategory(product, filterSlug)).length;
}

/** Canonical label for a category filter slug (e.g. "women" → "Women", "women-rings" → "Rings"). */
export function categoryDisplayName(filterSlug: string, tree: CategorySummary[]): string {
  const node = flattenCategoryTree(tree).find((entry) => entry.slug === filterSlug);
  if (node) return node.name;
  const indexNode = CATEGORY_INDEX.get(filterSlug);
  return indexNode?.name ?? filterSlug;
}

/**
 * Heuristic for how "complete" a catalogue entry is, used to pick the pieces
 * worth featuring on the home page. Real catalogue data (description, category,
 * images, featured flag) ranks above stub rows.
 */
export function productCompleteness(product: Product): number {
  let score = 0;
  if (product.featured) score += 10;
  if (product.description && product.description.trim().length > 0) score += 4;
  if (resolveCategoryName(product) !== UNCATEGORIZED) score += 2;
  if (product.images && product.images.length > 0) score += 1;
  return score;
}

/** Returns up to `limit` products, best-quality first (stable for ties). */
export function pickFeaturedProducts(products: Product[], limit = 4): Product[] {
  return [...products]
    .map((product, index) => ({ product, index, score: productCompleteness(product) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.product);
}
