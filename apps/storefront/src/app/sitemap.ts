import type { MetadataRoute } from 'next';
import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import { fetchProducts } from '@/lib/api';
import { buildCategoryTree, flattenCategoryTree } from '@/lib/catalog';

export const revalidate = 3600;

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100').replace(/\/$/, '');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/wishlist`, lastModified: now, changeFrequency: 'weekly', priority: 0.4 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/shipping-returns`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const apiProducts = await fetchProducts();
  const products = apiProducts.length > 0 ? apiProducts : DEMO_PRODUCTS;

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${base}/product/${product.slug}`,
    lastModified: product.createdOn ? new Date(product.createdOn) : now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // Every broad category (Men / Women / Kids) and each of its subcategories.
  const flatCategories = flattenCategoryTree(buildCategoryTree(products));
  const categoryRoutes: MetadataRoute.Sitemap = flatCategories.map((node) => ({
    url: `${base}/shop?category=${node.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: node.parentSlug ? 0.6 : 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
