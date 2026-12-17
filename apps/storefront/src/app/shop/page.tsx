import { DEMO_PRODUCTS } from '@smartecommerce/shared/demo-data';
import { fetchProducts } from '@/lib/api';
import { ShopClient } from '@/components/ShopClient';

interface ShopPageProps {
  searchParams?: Promise<{ category?: string | string[]; q?: string | string[] }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  // Fetch from API with fallback to demo data
  const apiProducts = await fetchProducts();
  const products = apiProducts.length > 0 ? apiProducts : DEMO_PRODUCTS;

  const resolvedParams = searchParams ? await searchParams : {};
  const rawCategory = resolvedParams.category;
  const initialCategoryParam = Array.isArray(rawCategory) ? rawCategory[0] : rawCategory;
  const rawQuery = resolvedParams.q;
  const initialQuery = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery;

  return (
    <ShopClient
      products={products}
      initialCategory={initialCategoryParam}
      initialQuery={initialQuery}
    />
  );
}
