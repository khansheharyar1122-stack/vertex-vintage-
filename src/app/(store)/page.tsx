import Image from "next/image";
import Link from "next/link";
import { getNewArrivals } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { TrustBar } from "@/components/TrustBar";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

const STATS = [
  { icon: "star", label: "4.9 / 5.0", sub: "Verified Pakistani buyers" },
  { icon: "groups", label: "50,000+", sub: "Active Trendora athletes" },
  { icon: "layers", label: "280 GSM", sub: "Combed heavyweight cotton" },
  { icon: "local_shipping", label: "48 HR", sub: "Rapid dispatch nationwide" },
];

const CATEGORIES = [
  {
    href: "/category/t-shirts",
    title: "T-Shirts",
    desc: "Heavyweight 240GSM combed cotton, dri-fit and oversized silhouettes.",
  },
  {
    href: "/category/trousers",
    title: "Trousers & Joggers",
    desc: "4-way stretch tapered fits engineered for all-day movement.",
  },
  {
    href: "/category/sports",
    title: "Activewear",
    desc: "Moisture-wicking compression and outerwear for high-output training.",
  },
];

export default async function HomePage() {
  const newArrivals = await getNewArrivals(4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-surface-container-lowest">
        <div className="mx-auto grid max-w-content items-center gap-10 px-margin-mobile py-16 lg:grid-cols-2 lg:px-margin lg:py-24">
          <div>
            <span className="mb-4 inline-block font-display text-xs font-semibold uppercase tracking-wide text-accent">
              A New Drop 04 &middot; 2026 Technical Collection
            </span>
            <h1 className="font-display text-4xl font-bold uppercase leading-[1.05] text-on-surface sm:text-5xl lg:text-6xl">
              Engineered Comfort. <span className="text-accent">Unrivaled Fit.</span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-on-surface-variant">
              Next-generation technical fabrics, oversized streetwear silhouettes, and premium
              athletic apparel built for disciplined performance across Pakistan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/category/t-shirts">
                <Button size="lg">Explore T-Shirts</Button>
              </Link>
              <Link href="/category/trousers">
                <Button variant="secondary" size="lg">
                  Shop Trousers
                </Button>
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">
              {STATS.map((stat) => (
                <div key={stat.label}>
                  <Icon name={stat.icon} className="text-accent" size={20} />
                  <p className="mt-1 font-display text-sm font-bold text-on-surface">
                    {stat.label}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md bg-surface-container-high lg:aspect-[3/4]">
            <Image
              src="/images/hero-athletes.jpg"
              alt="Trendora athletes wearing the new technical collection"
              fill
              priority
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Curated categories */}
      <section className="mx-auto max-w-content px-margin-mobile py-16 lg:px-margin">
        <p className="font-display text-xs font-semibold uppercase tracking-wide text-accent">
          Editorial Core Experience
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold uppercase text-on-surface sm:text-3xl">
          Curated Athletic Pieces
        </h2>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.href}
              href={cat.href}
              className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-md bg-surface-container-high p-5"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
              <div className="relative">
                <h3 className="font-display text-lg font-bold uppercase text-on-surface">
                  {cat.title}
                </h3>
                <p className="mt-1 max-w-[85%] text-xs text-on-surface-variant">{cat.desc}</p>
                <span className="mt-3 inline-flex items-center gap-1 font-display text-xs font-semibold uppercase tracking-wide text-accent">
                  Shop Now
                  <Icon name="arrow_forward" size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section className="mx-auto max-w-content px-margin-mobile py-16 lg:px-margin">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold uppercase text-on-surface sm:text-3xl">
            New Arrivals
          </h2>
          <Link
            href="/products?sort=newest"
            className="hidden font-display text-xs font-semibold uppercase tracking-wide text-accent sm:inline-flex"
          >
            View All &rarr;
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Brand story */}
      <section className="mx-auto grid max-w-content items-center gap-10 px-margin-mobile py-16 lg:grid-cols-2 lg:px-margin">
        <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-container-high">
          <Image
            src="/images/brand-story.jpg"
            alt="Trendora tailoring process"
            fill
            className="object-cover"
          />
        </div>
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-wide text-accent">
            Designed &amp; Engineered in Pakistan
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold uppercase leading-tight text-on-surface sm:text-3xl">
            Designed for precision. Cut for confidence.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">
            Trendora was born from an unapologetic demand for athletic wear that respects modern
            proportions without sacrificing technical performance. Every piece is developed,
            tested, and cut close to home &mdash; then stress-tested through daily wear.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div>
              <p className="font-display text-xl font-bold text-on-surface">100%</p>
              <p className="text-[11px] text-on-surface-variant">Ethically sourced cotton</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-on-surface">24+</p>
              <p className="text-[11px] text-on-surface-variant">Fit iterations per garment</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-on-surface">Zero</p>
              <p className="text-[11px] text-on-surface-variant">Unlicensed dropship markup</p>
            </div>
          </div>
        </div>
      </section>

      <TrustBar />

      {/* Lookbook */}
      <section className="mx-auto max-w-content px-margin-mobile py-16 lg:px-margin">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold uppercase text-on-surface sm:text-3xl">
            #TrendoraClub Lookbook
          </h2>
          <span className="hidden font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant sm:inline">
            Follow @trendora.athletics
          </span>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="relative aspect-square overflow-hidden rounded-sm bg-surface-container-high"
            >
              <Image
                src={`/images/lookbook-${(i % 5) + 1}.jpg`}
                alt="Trendora community lookbook"
                fill
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
