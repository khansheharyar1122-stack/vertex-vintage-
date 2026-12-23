import { z } from "zod";
import { AUDIENCES, CONDITIONS, MEASUREMENT_LABELS, PIECE_SOURCES, SECTION_TYPES, type MeasurementKey } from "@/types";
import { MAX_BAG_ITEMS } from "./site";

// Royal Mail format. The Crown Dependencies share it but aren't in the UK.
const POSTCODE =
  /^(GIR 0AA|(?:[A-Z]{1,2}\d[A-Z\d]?) \d[ABD-HJLNP-UW-Z]{2})$/;
const NON_UK_AREAS = /^(JE|GY|IM)\d/;

/** Uppercases and spaces a UK postcode. Null when it isn't one. */
export function normalisePostcode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (raw.length < 5 || raw.length > 7) return null;
  const spaced = `${raw.slice(0, -3)} ${raw.slice(-3)}`;
  return POSTCODE.test(spaced) && !NON_UK_AREAS.test(spaced) ? spaced : null;
}

/** Accepts 07…, 01/02/03…, +44… and 0044…; returns +44 form, or null. */
export function normaliseUkPhone(input: string): string | null {
  const digits = input.replace(/\(0\)/g, "").replace(/[\s().-]/g, "");
  const national = digits.replace(/^(\+44|0044)0?/, "0");
  return /^0[1-37]\d{8,9}$/.test(national) ? `+44${national.slice(1)}` : null;
}

const text = (max: number) => z.string().trim().max(max);
const required = (max: number, message: string) => text(max).min(1, message);

export const addressSchema = z.object({
  line1: required(120, "Enter the first line of your address."),
  line2: text(120).default(""),
  city: required(80, "Enter a town or city."),
  county: text(80).default(""),
  postcode: z.string().transform((v, ctx) => {
    const ok = normalisePostcode(v);
    if (!ok) {
      ctx.addIssue({ code: "custom", message: "Enter a valid UK postcode, like M1 1AE." });
      return z.NEVER;
    }
    return ok;
  }),
  country: z.literal("GB"),
});

export const customerSchema = z.object({
  name: required(100, "Enter your full name."),
  email: z.string().trim().toLowerCase().max(200).email("Enter a valid email address."),
  phone: z.string().transform((v, ctx) => {
    const ok = normaliseUkPhone(v);
    if (!ok) {
      ctx.addIssue({ code: "custom", message: "Enter a valid UK phone number." });
      return z.NEVER;
    }
    return ok;
  }),
});

const docId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export const checkoutSchema = z.object({
  productIds: z
    .array(docId)
    .min(1, "Your bag is empty.")
    .max(MAX_BAG_ITEMS)
    .refine((ids) => new Set(ids).size === ids.length, "Each piece can only be added once."),
  customer: customerSchema,
  shippingAddress: addressSchema,
  shippingMethodId: z.string().min(1, "Choose a delivery option.").max(64),
  paymentMethod: z.enum(["stripe", "paypal", "cod"]),
  couponCode: text(40).optional(),
  /** What the shopper was shown. The order is refused if it no longer matches. */
  expectedTotalPence: z.number().int().nonnegative(),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;

const imageSchema = z.object({ url: z.string().url().max(1000), path: z.string().min(1).max(300) });
const cm = z.number().positive().max(300);
const pence = z.number().int().min(0).max(10_000_000);

export const productSchema = z.object({
  title: required(120, "Give the piece a title."),
  description: text(4000),
  brand: text(80),
  category: z.string().regex(/^[a-z0-9-]{1,70}$/, "Choose a category."),
  audience: z.enum(AUDIENCES),
  sizeLabel: text(30),
  colour: text(40),
  measurements: z
    .object(
      Object.fromEntries(
        Object.keys(MEASUREMENT_LABELS).map((k) => [k, cm.optional()])
      ) as Record<MeasurementKey, z.ZodOptional<typeof cm>>
    )
    .strict(),
  condition: z.enum(CONDITIONS),
  flaws: z.array(required(200, "Remove empty flaw entries.")).max(20),
  pricePence: pence,
  /** Whether to show the last higher price crossed out. The server works out what it was. */
  showWas: z.boolean().default(false),
  images: z.array(imageSchema).max(12),
  publication: z.enum(["draft", "published", "archived"]),
  featured: z.boolean(),
});
export type ProductInput = z.infer<typeof productSchema>;

/** What must be true before a piece may appear on the storefront. */
export function publishProblems(p: ProductInput): string[] {
  const out: string[] = [];
  if (!p.images.length) out.push("Add at least one photo.");
  if (p.pricePence < 100) out.push("Set a price of £1 or more.");
  if (!p.description) out.push("Write a description.");
  if (!p.sizeLabel) out.push("Enter the label size (or “No label”).");
  if (!Object.keys(p.measurements).length) out.push("Add at least one measurement.");
  return out;
}

export const categorySchema = z.object({
  title: required(60, "Name the category."),
  description: text(300),
  active: z.boolean(),
  sort: z.number().int().min(0).max(999),
});

const urlOrEmpty = z.union([z.literal(""), z.string().trim().url("Enter a full https:// link.").startsWith("https://", "Enter a link that starts with https://")]);

export const settingsSchema = z.object({
  contactEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid contact email.")]),
  contactPhone: text(30),
  instagram: urlOrEmpty,
  tiktok: urlOrEmpty,
  facebook: urlOrEmpty.default(""),
  shippingMethods: z
    .array(
      z.object({
        id: docId,
        name: required(60, "Name every delivery option."),
        estimate: text(80),
        pricePence: pence,
        active: z.boolean(),
      })
    )
    .max(10),
  freeShippingOverPence: pence.nullable(),
  codEnabled: z.boolean(),
  codMaxPence: pence.nullable(),
  legalName: text(120),
  legalAddress: text(300),
  companyNumber: text(20),
  vatNumber: text(20),
});

const link = text(300).regex(/^(|#[a-z-]+|\/(?!\/)\S*|https:\/\/\S+)$/, "Links start with / for a page on this shop, or https:// for another site.");
const ids = z.array(docId).max(24, "Choose 24 pieces at most.");

export const homeSchema = z.object({
  announcement: text(140),
  announcementHref: link,
  heroImage: imageSchema.nullable(),
  home: z.object({
    title: required(80, "Write the main headline."),
    text: text(300),
    button: text(30),
    href: link,
    productIds: ids,
    saleInMenu: z.boolean(),
    sections: z
      .array(
        z.object({
          id: docId,
          type: z.enum(SECTION_TYPES),
          on: z.boolean(),
          title: text(100),
          text: text(600),
          button: text(30),
          href: link,
          tone: z.enum(["light", "dark", "olive"]),
          image: imageSchema.nullable(),
          source: z.enum(PIECE_SOURCES),
          category: z.string().regex(/^[a-z0-9-]{0,70}$/),
          maxPence: pence.nullable(),
          productIds: ids,
          layout: z.enum(["lead", "grid", "row"]),
          limit: z.number().int().min(1).max(24),
          code: z.string().trim().toUpperCase().regex(/^([A-Z0-9-]{3,30})?$/, "That promo code isn't valid."),
          endsOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Choose the last day from the calendar."),
        })
      )
      .max(30, "That's more sections than the homepage can hold.")
      .refine((s) => new Set(s.map((x) => x.id)).size === s.length, "Two sections share an id. Reload and try again."),
  }),
});

export const reviewSchema = z.object({
  rating: z.number({ error: "Choose how many stars." }).int().min(1, "Choose how many stars.").max(5),
  name: required(40, "Enter the name to show."),
  text: text(1500).min(10, "Write a sentence or two, so it helps other people."),
});

export const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, "Use 3–30 letters, numbers or dashes."),
    type: z.enum(["percentage", "fixed"]),
    value: z.number().int().positive("Enter a discount above zero."),
    minOrderPence: pence,
    expiresAt: z.string().datetime().nullable(),
    usageLimit: z.number().int().positive().nullable(),
    active: z.boolean(),
  })
  .refine((c) => c.type !== "percentage" || c.value <= 100, "A percentage can't be over 100.");

export const fulfilmentSchema = z.object({
  courier: required(60, "Enter the courier."),
  trackingNumber: text(80),
  trackingUrl: urlOrEmpty,
});

export function firstIssue(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Some details aren't valid.";
}
