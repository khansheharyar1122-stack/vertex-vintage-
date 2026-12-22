import { getCategories } from "@/lib/categories";
import { getShopProducts } from "@/lib/products";
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import { isAvailable } from "@/lib/stock";

export const revalidate = 1800;

const esc = (s: string) =>
  s
    // Characters XML 1.0 can't carry at all, then the ones that need escaping.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
const tag = (name: string, value: string) => (value ? `<g:${name}>${esc(value)}</g:${name}>` : "");

/** Product feed for Google Merchant Center: add this URL as a scheduled fetch. */
export async function GET() {
  const [products, categories] = await Promise.all([getShopProducts(), getCategories()]);
  const gender = { unisex: "unisex", men: "male", women: "female" };
  const items = products
    .filter((p) => p.images.length)
    .map((p) =>
      [
        "<item>",
        tag("id", p.sku),
        tag("title", p.title.slice(0, 150)),
        tag("description", p.description.slice(0, 5000)),
        tag("link", `${SITE_URL}/products/${p.slug}`),
        tag("image_link", p.images[0].url),
        ...p.images.slice(1, 11).map((i) => tag("additional_image_link", i.url)),
        tag("availability", isAvailable(p) ? "in_stock" : "out_of_stock"),
        tag("price", `${(p.pricePence / 100).toFixed(2)} GBP`),
        tag("condition", "used"),
        tag("brand", p.brand),
        // One-off vintage has no barcode or part number to give.
        tag("identifier_exists", "no"),
        tag("google_product_category", "1604"),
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
