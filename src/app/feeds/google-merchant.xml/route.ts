import { getCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";
import { feedTitle, productDescription } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import { isAvailable, isReduced } from "@/lib/stock";

export const revalidate = 1800;

const esc = (s: string) =>
  s
    // Characters XML 1.0 can't carry at all, then the ones that need escaping.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
const tag = (name: string, value: string) => (value ? `<g:${name}>${esc(value)}</g:${name}>` : "");

const gbp = (pence: number) => `${(pence / 100).toFixed(2)} GBP`;
// Google's own category numbers. Anything else is plain "Clothing".
const GOOGLE_CATEGORY: Record<string, string> = { "vintage-tees": "212", "sweatshirts-hoodies": "212", jackets: "5598", "trousers-denim": "204" };

/** Product feed for Google Merchant Center: add this URL as a scheduled fetch. */
export async function GET() {
  const [products, categories, settings] = await Promise.all([getShopProducts(), getCategories(), getSettings()]);
  // Only delivery prices the owner has really set. Without any, Merchant Center's own settings apply.
  const methods = settings.shippingMethods.filter((m) => m.active);
  const free = settings.freeShippingOverPence;
  const gender = { unisex: "unisex", men: "male", women: "female" };
  const items = products
    .filter((p) => p.images.length)
    .map((p) =>
      [
        "<item>",
        tag("id", p.sku),
        tag("title", feedTitle(p)),
        tag("description", (p.description || productDescription(p)).slice(0, 5000)),
        tag("link", `${SITE_URL}/products/${p.slug}`),
        tag("image_link", p.images[0].url),
        ...p.images.slice(1, 11).map((i) => tag("additional_image_link", i.url)),
        tag("availability", isAvailable(p) ? "in_stock" : "out_of_stock"),
        tag("price", gbp(isReduced(p) ? p.wasPence! : p.pricePence)),
        ...(isReduced(p) ? [tag("sale_price", gbp(p.pricePence))] : []),
        ...methods.map((m) => `<g:shipping>${tag("country", "GB")}${tag("service", m.name)}${tag("price", gbp(free != null && p.pricePence >= free ? 0 : m.pricePence))}</g:shipping>`),
        tag("condition", "used"),
        tag("brand", p.brand),
        // One-off vintage has no barcode or part number to give.
        tag("identifier_exists", "no"),
        tag("google_product_category", GOOGLE_CATEGORY[p.category] ?? "1604"),
        tag("product_type", categories.find((c) => c.slug === p.category)?.title ?? ""),
        tag("gender", gender[p.audience]),
        tag("age_group", "adult"),
        tag("color", p.colour),
        tag("size", p.sizeLabel),
        "</item>",
      ].join("")
    );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${SITE_NAME}</title><link>${SITE_URL}</link><description>${TAGLINE}</description>\n${items.join("\n")}\n</channel></rss>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } }
  );
}
