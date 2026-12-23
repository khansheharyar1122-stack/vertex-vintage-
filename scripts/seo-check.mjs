// Reads the shop the way a search engine does and reports what's wrong. Changes nothing.
//   npm run seo                                  the live site
//   npm run seo -- http://localhost:3000         another address
//   npm run seo -- --csv pages.csv               also saves every page it read
// Exits 1 if anything needs fixing. Warnings don't fail it.
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const csv = args.includes("--csv") ? args[args.indexOf("--csv") + 1] : null;
const base = (args.find((a) => /^https?:/.test(a)) ?? "https://www.vertexvintage.com").replace(/\/$/, "");
const local = /localhost|127\.0\.0\.1/.test(base);
const PRIVATE = ["/admin", "/account", "/checkout", "/search", "/login", "/signup", "/wishlist", "/unsubscribe"];
const LIMIT = 400;

const errors = [], warnings = [], pages = new Map(), statuses = new Map();
const bad = (where, what) => errors.push(`${where}  ${what}`);
const warn = (where, what) => warnings.push(`${where}  ${what}`);
const decode = (s) => s.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const pathOf = (url) => { const u = new URL(url, base); return u.pathname + u.search; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  // The live host blocks fast automated visits, so it gets slow ones.
  if (!local) await sleep(400);
  const res = await fetch(base + path, { redirect: "manual", headers: { "User-Agent": "vertex-seo-check" }, signal: AbortSignal.timeout(30000) });
  statuses.set(path, res.status);
  return { status: res.status, location: res.headers.get("location"), robots: res.headers.get("x-robots-tag") ?? "", body: await res.text() };
}

const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, "i")); return m ? decode(m[1] ?? m[2]) : null; };
const meta = (html, key) => { const t = (html.match(/<meta\s[^>]*>/gi) ?? []).find((x) => attr(x, "name") === key || attr(x, "property") === key); return t ? attr(t, "content") ?? "" : ""; };

function read(path, res) {
  const html = res.body;
  const canon = (html.match(/<link\s[^>]*>/gi) ?? []).find((t) => attr(t, "rel") === "canonical");
  const visible = html.replace(/<(script|style|svg|noscript|template)[\s\S]*?<\/\1>/gi, " ");
  const ld = [];
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi))
    try { ld.push(JSON.parse(m[1])); } catch { bad(path, "structured data isn't valid JSON"); }
  const images = visible.match(/<img\s[^>]*>/gi) ?? [];
  return {
    path,
    title: decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim()),
    description: meta(html, "description"),
    canonical: canon ? attr(canon, "href") : "",
    noindex: /noindex/i.test(meta(html, "robots") + res.robots),
    h1: (visible.match(/<h1[\s>]/gi) ?? []).length,
    words: visible.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length,
    images: images.length,
    noAlt: images.filter((t) => attr(t, "alt") === null).length,
    links: [...new Set((visible.match(/<a\s[^>]*>/gi) ?? []).map((t) => attr(t, "href")).filter((h) => h && (h.startsWith("/") || h.startsWith(base))).map((h) => pathOf(h).split("#")[0]))],
    ld,
  };
}

function checkProduct(p, ld) {
  const need = (ok, what, hard = true) => ok || (hard ? bad : warn)(p.path, `product: ${what}`);
  const o = ld.offers ?? {};
  need(ld.name, "no name");
  need(ld.image?.length, "no photo");
  need(o.price > 0 && o.priceCurrency === "GBP", "no GBP price");
  need(/InStock|OutOfStock|SoldOut/.test(o.availability ?? ""), "no availability");
  need(o.hasMerchantReturnPolicy, "no returns policy");
  need(o.shippingDetails, "no delivery price. Set one in the admin", false);
  need(ld.brand, "no brand. Leave it if the maker is unknown", false);
  need(ld.color, "no colour", false);
  need((ld.image?.length ?? 0) >= 4, `only ${ld.image?.length ?? 0} photos`, false);
  need((ld.description ?? "").length >= 120, "description is under 120 characters", false);
  const sold = /SoldOut/.test(o.availability ?? "");
  need(!sold || /sold/i.test(p.title), "sold, but the title doesn't say so");
}

// 1. robots.txt and the sitemap
const robots = await get("/robots.txt");
if (robots.status !== 200) bad("/robots.txt", `returned ${robots.status}`);
if (!/sitemap:/i.test(robots.body)) bad("/robots.txt", "doesn't name the sitemap");
if (/^disallow:\s*\/\s*$/im.test(robots.body)) bad("/robots.txt", "blocks the whole site");
for (const p of ["/admin", "/checkout", "/account"]) if (!robots.body.includes(`Disallow: ${p}`)) bad("/robots.txt", `doesn't block ${p}`);

const map = await get("/sitemap.xml");
if (map.status !== 200) bad("/sitemap.xml", `returned ${map.status}`);
const listed = [...map.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
if (!listed.length) bad("/sitemap.xml", "is empty");
if (new Set(listed).size !== listed.length) bad("/sitemap.xml", "lists a page twice");
const site = listed[0] ? new URL(listed[0]).origin : base;
if (!local && site !== base) bad("/sitemap.xml", `points at ${site}, not ${base}`);
const inMap = new Set(listed.map((u) => new URL(u).pathname));

// 2. Every page in the sitemap, then every page they link to
const queue = [...inMap];
const from = new Map(queue.map((p) => [p, "the sitemap"]));
while (queue.length && pages.size < LIMIT) {
  const batch = queue.splice(0, local ? 6 : 1);
  await Promise.all(batch.map(async (path) => {
    let res;
    try { res = await get(path); } catch (e) { return bad(path, `didn't load (${e.name}), linked from ${from.get(path)}`); }
    if (res.status >= 300 && res.status < 400) return inMap.has(path) ? bad(path, "is in the sitemap but redirects") : warn(path, `redirects to ${res.location}, linked from ${from.get(path)}`);
    if (res.status !== 200) return bad(path, `returned ${res.status}, linked from ${from.get(path)}`);
    const p = read(path, res);
    pages.set(path, p);
    for (const l of p.links) if (!from.has(l) && !/^\/(api|_next|admin)\b/.test(l) && !l.includes("?")) { from.set(l, path); queue.push(l); }
  }));
}

// 3. Each page
const titles = new Map(), descriptions = new Map();
for (const p of pages.values()) {
  if (inMap.has(p.path) && p.noindex) bad(p.path, "is in the sitemap but marked noindex");
  if (PRIVATE.some((x) => p.path === x || p.path.startsWith(`${x}/`)) && !p.noindex) bad(p.path, "is private but search engines may list it");
  if (p.noAlt) bad(p.path, `${p.noAlt} of ${p.images} images have no alt attribute`);
  if (p.noindex) continue;
  if (!inMap.has(p.path)) warn(p.path, "can be listed but isn't in the sitemap");
  if (!p.title) bad(p.path, "no title");
  else if (p.title.length > 75) warn(p.path, `title is ${p.title.length} characters and may be cut short`);
  if (!p.description) bad(p.path, "no description");
  else if (p.description.length < 60 || p.description.length > 165) warn(p.path, `description is ${p.description.length} characters`);
  if (p.h1 !== 1) bad(p.path, `${p.h1} main headings`);
  if (p.canonical.replace(/\/$/, "") !== `${site}${p.path}`.replace(/\/$/, "")) bad(p.path, `canonical is ${p.canonical || "missing"}`);
  if (p.words < 120) warn(p.path, `only ${p.words} words`);
  for (const [seen, text, what] of [[titles, p.title, "title"], [descriptions, p.description, "description"]])
    if (text) seen.has(text) ? bad(p.path, `same ${what} as ${seen.get(text)}`) : seen.set(text, p.path);
  const types = p.ld.map((x) => x["@type"]);
  if (p.path === "/" && !types.includes("OnlineStore")) bad(p.path, "no store structured data");
  if (p.path.startsWith("/guides/") && !types.includes("Article")) bad(p.path, "no article structured data");
  if (p.path.startsWith("/products/")) {
    const ld = p.ld.find((x) => x["@type"] === "Product");
    ld ? checkProduct(p, ld) : bad(p.path, "no product structured data");
  }
}

// 4. Things that should not be found or listed
for (const path of ["/no-such-page-seo", "/products/no-such-piece-seo", "/guides/no-such-guide-seo"]) {
  const r = await get(path);
  if (r.status !== 404) bad(path, `should be 404, was ${r.status}`);
}
for (const path of PRIVATE.filter((p) => !pages.has(p) && p !== "/admin")) {
  const r = await get(path);
  if (r.status === 200 && !read(path, r).noindex) bad(path, "is private but search engines may list it");
}
const linked = new Set([...pages.values()].flatMap((p) => p.links.filter((l) => l !== p.path)));
for (const path of inMap) if (path !== "/" && !linked.has(path)) warn(path, "is in the sitemap but nothing links to it");

const all = [...pages.values()];
if (csv) {
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const cols = ["path", "indexable", "in_sitemap", "title", "title_length", "description", "description_length", "words", "images", "structured_data"];
  writeFileSync(csv, [cols.join(","), ...all.map((p) => [p.path, !p.noindex, inMap.has(p.path), p.title, p.title.length, p.description, p.description.length, p.words, p.images, p.ld.map((x) => x["@type"]).join(" ")].map(cell).join(","))].join("\n") + "\n");
}
console.log(`${base}: read ${all.length} pages, ${all.filter((p) => !p.noindex).length} open to search engines, ${inMap.size} in the sitemap, ${all.filter((p) => p.path.startsWith("/products/")).length} products.`);
if (warnings.length) console.log(`\n${warnings.length} worth a look\n  ${warnings.join("\n  ")}`);
if (errors.length) console.log(`\n${errors.length} to fix\n  ${errors.join("\n  ")}`);
else console.log("\nNothing to fix.");
process.exit(errors.length ? 1 : 0);
