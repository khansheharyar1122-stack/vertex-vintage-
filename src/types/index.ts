export type ProductStatus = "active" | "draft" | "archived";

export interface ProductVariant {
  color: string;
  colorHex: string;
  size: string;
  stock: number;
  sku: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: "t-shirts" | "trousers" | "sports";
  subcategory: string;
  images: string[];
  price: number;
  salePrice: number | null;
  discountPercent: number | null;
  sku: string;
  status: ProductStatus;
  featured: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  colors: { name: string; hex: string }[];
  sizes: string[];
  variants: ProductVariant[];
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  image: string;
  color: string;
  size: string;
  unitPrice: number;
  quantity: number;
  sku: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine: string;
  landmark?: string;
  city: string;
  area: string;
  postalCode?: string;
  isDefault: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  items: CartLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paymentMethod: "cod" | "card";
  paymentStatus: "pending" | "paid" | "failed";
  shippingAddress: Address;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minOrderAmount: number;
  expiresAt: string;
  usageLimit: number;
  timesUsed: number;
  active: boolean;
}
