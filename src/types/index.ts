export const CONDITIONS = ["Excellent", "Very Good", "Good"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const AUDIENCES = ["unisex", "men", "women"] as const;
export type Audience = (typeof AUDIENCES)[number];

export type Publication = "draft" | "published" | "archived";

/** Inventory lifecycle of a one-off piece. Written only by the server. */
export const STOCK_STATUSES = [
  "available",
  "reserved",
  "sold",
  "dispatched",
  "delivered",
] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export interface ProductImage {
  url: string;
  /** Storage object path, so the file can be deleted with the product. */
  path: string;
}

/** Garment measurements, laid flat, in centimetres. */
export type Measurements = Partial<Record<MeasurementKey, number>>;
export const MEASUREMENT_LABELS = {
  chest: "Pit to pit",
  length: "Length",
  shoulder: "Shoulder to shoulder",
  sleeve: "Sleeve",
  waist: "Waist (flat)",
  hip: "Hip (flat)",
  rise: "Front rise",
  inseam: "Inside leg",
  hem: "Leg opening",
} as const;
export type MeasurementKey = keyof typeof MEASUREMENT_LABELS;

export interface PricePoint {
  pence: number;
  from: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  title: string;
  description: string;
  /** Maker on the label. Empty when it can't be identified. */
  brand: string;
  category: string;
  audience: Audience;
  sizeLabel: string;
  colour: string;
  measurements: Measurements;
  condition: Condition;
  flaws: string[];
  pricePence: number;
  /** An earlier, higher price this piece really was on sale at, shown crossed out. */
  wasPence: number | null;
  /** Every price it has been published at, oldest first. Written by the server. */
  prices: PricePoint[];
  images: ProductImage[];
  publication: Publication;
  stockStatus: StockStatus;
  /** ISO time an unpaid hold lapses. Only meaningful while `reserved`. */
  reservedUntil: string | null;
  featured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  slug: string;
  title: string;
  description: string;
  active: boolean;
  sort: number;
}

/** One line in the bag. There is no quantity: every piece is one of one. */
export interface CartLine {
  productId: string;
  slug: string;
  sku: string;
  title: string;
  image: string;
  sizeLabel: string;
  condition: Condition;
  pricePence: number;
}

export const ORDER_STATUSES = [
  "pending_payment",
  "confirmed",
  "packing",
  "dispatched",
  "delivered",
  "returned",
  "cancelled",
  "expired",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type PaymentMethod = "stripe" | "paypal" | "cod";
export type PaymentStatus =
  | "unpaid"
  | "processing"
  /** PayPal has the payment but hasn't decided on it yet. */
  | "in_review"
  | "paid"
  | "failed"
  | "refund_pending"
  | "partially_refunded"
  | "refunded";

export interface Address {
  line1: string;
  line2: string;
  city: string;
  county: string;
  postcode: string;
  country: "GB";
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
}

export interface ShippingMethod {
  id: string;
  name: string;
  estimate: string;
  pricePence: number;
  active: boolean;
}

export interface Fulfilment {
  courier: string;
  trackingNumber: string;
  trackingUrl: string;
  dispatchedAt: string | null;
  deliveredAt: string | null;
}

export interface OrderEvent {
  at: string;
  type: string;
  note: string;
}

/** A refund that has been sent to the provider and not yet confirmed. */
export interface RefundInFlight {
  amountPence: number;
  key: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customer: Customer;
  shippingAddress: Address;
  items: CartLine[];
  /** The ids in `items`, so orders can be looked up by piece. */
  productIds: string[];
  subtotalPence: number;
  discountPence: number;
  couponCode: string | null;
  shippingPence: number;
  shippingMethod: { id: string; name: string; estimate: string };
  totalPence: number;
  refundedPence: number;
  refundInFlight?: RefundInFlight | null;
  /** What an open dispute with the payment provider is about. */
  dispute?: string | null;
  /** Kinds of email that didn't send and need another try. */
  failedEmails?: string[];
  /** True while `failedEmails` has anything in it, so those orders can be queried. */
  emailFailed?: boolean;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** Stripe payment intent or PayPal capture id, once money has moved. */
  paymentRef: string | null;
  /** Stripe Checkout Session or PayPal order id. */
  providerSessionId: string | null;
  status: OrderStatus;
  reservedUntil: string | null;
  fulfilment: Fulfilment;
  events: OrderEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  code: string;
  type: "percentage" | "fixed";
  /** Percent for `percentage`, pence for `fixed`. */
  value: number;
  minOrderPence: number;
  expiresAt: string | null;
  usageLimit: number | null;
  timesUsed: number;
  active: boolean;
}

/** What a customer said about an order they received. Its id is the order's. */
export interface Review {
  id: string;
  orderNumber: string;
  name: string;
  /** 1 to 5. */
  rating: number;
  text: string;
  /** What they bought, as it was listed. */
  piece: string;
  status: "new" | "shown" | "hidden";
  /** Why it was hidden. Never "it was negative". */
  hiddenBecause: string;
  reply: string;
  createdAt: string;
}
export type PublicReview = Pick<Review, "id" | "name" | "rating" | "text" | "piece" | "reply" | "createdAt">;

export const SECTION_TYPES = ["facts", "pieces", "offer", "types", "spotlight", "brands", "fit", "story", "reviews", "grades"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
export const PIECE_SOURCES = ["new", "featured", "sale", "category", "under", "picked"] as const;
export type PieceSource = (typeof PIECE_SOURCES)[number];

/** One block of the homepage. Every type uses the same fields and ignores the rest. */
export interface HomeSection {
  id: string;
  type: SectionType;
  on: boolean;
  title: string;
  text: string;
  button: string;
  href: string;
  tone: "light" | "dark" | "olive";
  image: ProductImage | null;
  source: PieceSource;
  category: string;
  maxPence: number | null;
  productIds: string[];
  layout: "lead" | "grid" | "row";
  limit: number;
  /** A promo code. The section hides itself once the code stops working. */
  code: string;
  /** Last UK day it shows, as 2026-12-31. Empty for no end. */
  endsOn: string;
}

export interface HomeConfig {
  title: string;
  text: string;
  button: string;
  href: string;
  /** Pieces to hang in the opening rail. Empty means featured, then newest. */
  productIds: string[];
  saleInMenu: boolean;
  sections: HomeSection[];
}

export interface StoreSettings {
  announcement: string;
  announcementHref: string;
  heroImage: ProductImage | null;
  /** Null until the owner first saves the homepage. */
  home: HomeConfig | null;
  contactEmail: string;
  contactPhone: string;
  instagram: string;
  tiktok: string;
  facebook: string;
  shippingMethods: ShippingMethod[];
  freeShippingOverPence: number | null;
  codEnabled: boolean;
  codMaxPence: number | null;
  /** Trading details UK law requires a shop to publish. */
  legalName: string;
  legalAddress: string;
  companyNumber: string;
  vatNumber: string;
}
