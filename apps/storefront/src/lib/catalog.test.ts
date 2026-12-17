import { describe, it, expect } from 'vitest';
import type { Product } from '@smartecommerce/shared/types';
import {
  slugify,
  inferCategoryName,
  resolveCategoryName,
  resolveCategoryLabel,
  resolveCategoryPath,
  buildCategoryTree,
  flattenCategoryTree,
  resolveCategoryParam,
  productMatchesCategory,
  pickFeaturedProducts,
  productCompleteness,
  CATEGORY_TREE,
  UNCATEGORIZED,
} from './catalog';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    slug: 'p1',
    name: 'Plain Product',
    description: '',
    price: 100000,
    mrp: 100000,
    hsnCode: '7113',
    gstRate: 3,
    metal: 'Gold',
    category: UNCATEGORIZED,
    images: [],
    stock: 1,
    reviews: [],
    featured: false,
    ...overrides,
  };
}

describe('slugify', () => {
  it('creates url-safe slugs', () => {
    expect(slugify('Rings')).toBe('rings');
    expect(slugify('  Gold & Diamond  ')).toBe('gold-and-diamond');
    expect(slugify('Mangalsutra / Chains')).toBe('mangalsutra-chains');
  });
});

describe('CATEGORY_TREE', () => {
  it('has three broad categories with the expected subcategories', () => {
    expect(CATEGORY_TREE.map((branch) => branch.name)).toEqual(['Men', 'Women', 'Kids']);
    expect(CATEGORY_TREE.find((b) => b.slug === 'men')?.children.map((c) => c.name)).toEqual([
      'Chains',
      'Bracelets',
      'Rings',
    ]);
    expect(CATEGORY_TREE.find((b) => b.slug === 'women')?.children.map((c) => c.name)).toEqual([
      'Necklaces',
      'Rings',
      'Chains',
      'Earrings',
      'Longhar',
      'Moti Necklace',
      'Choker',
      'Tika',
      'Chapka',
    ]);
    expect(CATEGORY_TREE.find((b) => b.slug === 'kids')?.children.map((c) => c.name)).toEqual([
      'Bangles',
      'Kada',
      'Bracelets',
      'Rings',
      'Lockets',
    ]);
  });
});

describe('resolveCategoryPath / resolveCategoryName', () => {
  it('uses the API hierarchy fields when present', () => {
    const path = resolveCategoryPath(
      makeProduct({
        category: 'Rings',
        categorySlug: 'women-rings',
        parentCategory: 'Women',
        parentCategorySlug: 'women',
      }),
    );
    expect(path).toEqual({ name: 'Rings', slug: 'women-rings', parentName: 'Women', parentSlug: 'women' });
    expect(resolveCategoryLabel(makeProduct({ category: 'Rings', categorySlug: 'women-rings', parentCategory: 'Women', parentCategorySlug: 'women' }))).toBe('Women · Rings');
  });

  it('keeps assigned category names and resolves ambiguity via parent', () => {
    expect(resolveCategoryName(makeProduct({ category: 'Rings' }))).toBe('Rings');
    expect(resolveCategoryPath(makeProduct({ category: 'Rings' }))?.slug).toBe('women-rings');
    expect(
      resolveCategoryPath(makeProduct({ category: 'Rings', parentCategory: 'Kids', parentCategorySlug: 'kids' }))?.slug,
    ).toBe('kids-rings');
    expect(
      resolveCategoryPath(makeProduct({ category: 'Chains', parentCategory: 'Men', parentCategorySlug: 'men' }))?.slug,
    ).toBe('men-chains');
  });

  it('infers from the product name when uncategorised', () => {
    expect(resolveCategoryPath(makeProduct({ name: 'Pearl Drop Earrings' }))).toMatchObject({
      name: 'Earrings',
      slug: 'women-earrings',
      parentSlug: 'women',
    });
    expect(resolveCategoryPath(makeProduct({ name: 'Diamond Solitaire Pendant' }))).toMatchObject({
      name: 'Necklaces',
      slug: 'women-necklaces',
      parentSlug: 'women',
    });
    expect(resolveCategoryPath(makeProduct({ name: 'Zainab 22K Gold Ring' }))).toMatchObject({
      name: 'Rings',
      slug: 'women-rings',
      parentSlug: 'women',
    });
    expect(resolveCategoryPath(makeProduct({ name: 'Antique Gold Kada' }))).toMatchObject({
      name: 'Kada',
      slug: 'kids-kada',
      parentSlug: 'kids',
    });
    expect(resolveCategoryPath(makeProduct({ name: 'Kids Gold Locket' }))).toMatchObject({
      name: 'Lockets',
      slug: 'kids-lockets',
    });
    expect(resolveCategoryPath(makeProduct({ name: 'Bridal Longhar' }))).toMatchObject({
      name: 'Longhar',
      slug: 'women-longhar',
    });
  });

  it('falls back to Uncategorized', () => {
    expect(resolveCategoryName(makeProduct({ name: 'Mystery Item' }))).toBe(UNCATEGORIZED);
    expect(resolveCategoryPath(makeProduct({ name: 'Mystery Item' }))).toBeNull();
  });

  it('does not confuse "earrings" with "rings"', () => {
    expect(inferCategoryName('Diamond Stud Earrings')).toBe('Earrings');
    expect(inferCategoryName('Diamond Stud Earrings')).not.toBe('Rings');
  });

  it('keeps custom admin categories that are not in the tree', () => {
    const path = resolveCategoryPath(makeProduct({ category: 'Anklets' }));
    expect(path).toMatchObject({ name: 'Anklets', slug: 'anklets' });
    expect(resolveCategoryName(makeProduct({ category: 'Anklets' }))).toBe('Anklets');
  });
});

describe('buildCategoryTree', () => {
  it('always includes the three broad categories with live grouped counts', () => {
    const products = [
      makeProduct({ id: '1', category: 'Rings', categorySlug: 'women-rings', parentCategory: 'Women', parentCategorySlug: 'women' }),
      makeProduct({ id: '2', category: 'Rings', categorySlug: 'women-rings', parentCategory: 'Women', parentCategorySlug: 'women' }),
      makeProduct({ id: '3', name: 'Pearl Drop Earrings' }),
      makeProduct({ id: '4', name: 'Mystery Item' }),
      makeProduct({ id: '5', category: 'Chains', categorySlug: 'men-chains', parentCategory: 'Men', parentCategorySlug: 'men' }),
    ];
    const tree = buildCategoryTree(products);
    expect(tree.map((c) => [c.name, c.count])).toEqual([
      ['Men', 1],
      ['Women', 3],
      ['Kids', 0],
    ]);
    expect(tree[0].children?.map((c) => [c.slug, c.count])).toEqual([
      ['men-chains', 1],
      ['men-bracelets', 0],
      ['men-rings', 0],
    ]);
    expect(tree[1].children?.find((c) => c.slug === 'women-rings')?.count).toBe(2);
    expect(tree[1].children?.find((c) => c.slug === 'women-earrings')?.count).toBe(1);
    expect(tree[1].children?.length).toBe(9);
    expect(tree[2].children?.map((c) => c.slug)).toEqual([
      'kids-bangles',
      'kids-kada',
      'kids-bracelets',
      'kids-rings',
      'kids-lockets',
    ]);
  });

  it('appends extra categories found in the catalogue', () => {
    const products = [makeProduct({ id: '1', category: 'Anklets' })];
    const tree = buildCategoryTree(products);
    expect(tree[tree.length - 1]).toMatchObject({ name: 'Anklets', slug: 'anklets', count: 1 });
  });
});

describe('resolveCategoryParam', () => {
  const tree = buildCategoryTree([
    makeProduct({ id: '1', category: 'Rings', categorySlug: 'women-rings', parentCategory: 'Women', parentCategorySlug: 'women' }),
    makeProduct({ id: '2', category: 'Anklets' }),
  ]);

  it('matches by slug, legacy alias or name, case-insensitively', () => {
    expect(resolveCategoryParam('women-rings', tree)).toBe('women-rings');
    expect(resolveCategoryParam('Women', tree)).toBe('women');
    expect(resolveCategoryParam('kids', tree)).toBe('kids');
    expect(resolveCategoryParam('rings', tree)).toBe('women-rings');
    expect(resolveCategoryParam('Rings', tree)).toBe('women-rings');
    expect(resolveCategoryParam('necklaces', tree)).toBe('women-necklaces');
    expect(resolveCategoryParam('Earrings', tree)).toBe('women-earrings');
    expect(resolveCategoryParam('bangles', tree)).toBe('kids-bangles');
    expect(resolveCategoryParam('anklets', tree)).toBe('anklets');
  });

  it('returns all for missing or unknown values', () => {
    expect(resolveCategoryParam(undefined, tree)).toBe('all');
    expect(resolveCategoryParam('nonsense', tree)).toBe('all');
  });
});

describe('productMatchesCategory', () => {
  const ring = makeProduct({ category: 'Rings', categorySlug: 'women-rings', parentCategory: 'Women', parentCategorySlug: 'women' });
  const bangle = makeProduct({ category: 'Bangles', categorySlug: 'kids-bangles', parentCategory: 'Kids', parentCategorySlug: 'kids' });
  const earring = makeProduct({ name: 'Pearl Drop Earrings' });

  it('parent slug matches every descendant', () => {
    expect(productMatchesCategory(ring, 'women')).toBe(true);
    expect(productMatchesCategory(earring, 'women')).toBe(true);
    expect(productMatchesCategory(bangle, 'women')).toBe(false);
    expect(productMatchesCategory(bangle, 'kids')).toBe(true);
  });

  it('child slug matches only that subcategory', () => {
    expect(productMatchesCategory(ring, 'women-rings')).toBe(true);
    expect(productMatchesCategory(ring, 'women-necklaces')).toBe(false);
    expect(productMatchesCategory(earring, 'women-earrings')).toBe(true);
  });

  it('all matches everything and uncategorised matches nothing specific', () => {
    const mystery = makeProduct({ name: 'Mystery' });
    expect(productMatchesCategory(mystery, 'all')).toBe(true);
    expect(productMatchesCategory(mystery, 'women')).toBe(false);
  });
});

describe('flattenCategoryTree', () => {
  it('lists parents then their children in order', () => {
    const tree = buildCategoryTree([]);
    const flat = flattenCategoryTree(tree);
    expect(flat[0].slug).toBe('men');
    expect(flat[1].slug).toBe('men-chains');
    expect(flat.length).toBe(20);
  });
});

describe('pickFeaturedProducts', () => {
  it('ranks complete products above stub rows', () => {
    const stub = makeProduct({ id: 'stub', name: 'E2E Ring', images: ['https://example.com/ring.jpg'] });
    const realA = makeProduct({ id: 'a', name: 'Royal Gold Ring', category: 'Rings', description: 'x', images: ['u'] });
    const realB = makeProduct({ id: 'b', name: 'Zainab 22K Gold Ring', description: 'x' });
    const realC = makeProduct({ id: 'c', name: 'Pearl Drop Earrings', description: 'x' });
    const featured = makeProduct({ id: 'f', name: 'Mystery', featured: true });

    expect(productCompleteness(stub)).toBeLessThan(productCompleteness(realA));

    const picked = pickFeaturedProducts([stub, realA, realB, realC, featured], 4);
    expect(picked.map((p) => p.id)).toEqual(['f', 'a', 'b', 'c']);
  });
});
