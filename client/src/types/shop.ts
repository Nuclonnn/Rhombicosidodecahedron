export type UserRole = 'customer' | 'manager' | 'admin';
export type OrderStatus = 'received' | 'printing' | 'ready' | 'issued' | 'cancelled';
export type CustomRequestStatus = 'new' | 'quoted' | 'in_progress' | 'done';

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
}

export interface ProductVariant {
  id: number;
  label: string;
  scaleMm: number;
  isPrimed: boolean;
  priceRub: number;
  stock: number;
}

export interface Product {
  id: number;
  slug: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: {
    slug: string;
    name: string;
  };
  material: {
    code: string;
    name: string;
  };
  minPriceRub?: number;
  inStock?: boolean;
  variants: ProductVariant[];
}

export interface ProductReview {
  id: number;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface GuestMigrationSummary {
  orders: number;
  customRequests: number;
  favourites: number;
}

export interface OrderItemView {
  variantId: number;
  productSlug: string;
  productTitle: string;
  variantLabel: string;
  quantity: number;
  unitPriceRub: number;
}

export interface OrderView {
  id: number;
  status: OrderStatus;
  deliveryMethodCode: string;
  deliveryAddress: string | null;
  deliveryRub: number;
  subtotalRub: number;
  totalRub: number;
  createdAt: string;
  customerName?: string;
  contactEmail?: string;
  phone?: string;
  items: OrderItemView[];
}

export interface CustomRequestView {
  id: number;
  contactEmail: string;
  workType: 'print' | 'model';
  description: string;
  fileUrl: string | null;
  externalLink: string | null;
  status: CustomRequestStatus;
  quotedPriceRub: number | null;
  staffNote: string | null;
  createdAt: string;
}
