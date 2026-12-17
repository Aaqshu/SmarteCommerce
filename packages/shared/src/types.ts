export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number; // in INR paise (₹1 = 100 paise)
  mrp: number;
  hsnCode: string;
  gstRate: number; // percentage
  metal: 'Gold' | 'Platinum' | 'Silver' | 'Diamond' | 'Pearl' | 'Ruby' | 'Mixed';
  purity?: string; // e.g. "22K", "18K", "92.5%"
  category: string;
  categoryId?: string;
  /** URL slug of the (sub)category, e.g. "women-rings". */
  categorySlug?: string;
  /** Broad parent category name, e.g. "Women". */
  parentCategory?: string;
  /** Broad parent category slug, e.g. "women". */
  parentCategorySlug?: string;
  createdOn?: string | null;
  status?: string;
  images: string[];
  stock: number;
  weight?: number; // in grams
  reviews: Review[];
  /** Aggregated review rating from the reviews API (when available). */
  ratingAverage?: number;
  /** Number of reviews in the aggregate (when available). */
  ratingCount?: number;
  featured?: boolean;
}

export interface Review {
  id: string;
  customerName: string;
  rating: number; // 1-5
  comment: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedVariant?: string;
}

export interface TenantConfig {
  name: string;
  tagline: string;
  logo: string; // emoji or URL
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  currency: string;
  locale: string;
  ownerName?: string;
  phones?: string[];
  instagram?: string;
  address?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  productCount: number;
  parentId?: string | null;
  parentName?: string | null;
  parentSlug?: string | null;
  sortOrder?: number;
}
