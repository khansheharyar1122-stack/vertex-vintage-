import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import type { Category, HomeSection, MeasurementKey, Product, PublicReview, StoreSettings } from "@/types";
import { MEASUREMENT_LABELS } from "@/types";
import { ButtonLink } from "@/components/Button";
import { CategoryTile } from "@/components/CategoryTile";
import { GarmentFlat } from "@/components/GarmentFlat";
import { Icon } from "@/components/Icon";
import { Price } from "@/components/Price";
import { ProductCard, ProductGrid } from "@/components/ProductCard";
import { ReviewCard } from "@/components/ReviewCard";
import { Stars } from "@/components/Stars";
import { allCategories } from "@/lib/categories";
import { CONDITION_GUIDE } from "@/lib/condition-guide";
import { brandsIn, homeOf, piecesFor, railPieces, seeAllHref, spotlightPiece, stillOn } from "@/lib/home";
import { summarise } from "@/lib/review-rules";
import { CopyCode } from "./CopyCode";
import { Monogram } from "./Monogram";
import { Rail } from "./Rail";

export interface HomeData {
  settings: Pick<StoreSettings, "heroImage" | "home">;
  products: Product[];
  categories: Category[];
  reviews: PublicReview[];
}

const TONES = {
  light: "bg-background text-on-surface",
  dark: "bg-ink text-bone",
  olive: "bg-accent text-on-accent",
};
const quiet = (tone: HomeSection["tone"]) => (tone === "light" ? "text-on-surface-variant" : tone === "dark" ? "text-bone-muted" : "text-on-accent");
const h2 = "headline text-[1.75rem] sm:text-4xl lg:text-[2.75rem]";

/** 1 for a few short words, up to 3 for a long line. One long word also needs smaller type to fit a phone. */
const lengthOf = (title: string) => {
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  return title.length <= 22 && longest <= 8 ? 1 : title.length <= 45 && longest <= 12 ? 2 : 3;
};

/** The whole homepage from its saved settings. The admin's preview draws the same thing. */
export function HomeView(data: HomeData) {
  const home = homeOf(data.settings);
  const rail = railPieces(home, data.products);
  const photo = data.settings.heroImage;
  // A long headline is set smaller, so whatever the owner writes still fits.
  const size = {
    1: "text-[clamp(2.25rem,10.5vw,3.75rem)] lg:text-[clamp(3.1rem,5.1vw,4.6rem)]",
    2: "text-[clamp(2rem,9vw,3.25rem)] lg:text-[clamp(3rem,4.6vw,4.25rem)]",
    3: "text-[clamp(1.75rem,7.5vw,2.75rem)] lg:text-[clamp(2.5rem,3.6vw,3.5rem)]",
  }[lengthOf(home.title)];
  const intro = (
    <>
      <h1 className={clsx("headline text-balance !leading-[1.04]", size)}>{home.title}</h1>
      {home.text && <p className={clsx("mt-4 max-w-sm text-base leading-relaxed lg:mt-6 lg:text-lg lg:leading-relaxed", photo ? "text-bone" : "text-bone-muted")}>{home.text}</p>}
      {home.button && (
        <ButtonLink href={home.href || "/products"} variant="inverse" size="lg" className="mt-6">
          {home.button}
        </ButtonLink>
      )}
    </>
  );

  return (
    <>
      <section className="overflow-hidden bg-ink text-bone">
        {photo ? (
          <div className="relative flex min-h-[calc(100svh-4rem)] items-end pb-10 pt-40 lg:min-h-[min(calc(100vh-72px),1000px)] lg:pb-14">
            <Image src={photo.url} alt="" fill priority sizes="100vw" className="object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10" />
            <div className="wrap relative w-full">{intro}</div>
          </div>
        ) : (
          <>
            <div className="wrap relative grid lg:min-h-[min(33vw,520px)] lg:grid-cols-[1fr_1fr] lg:items-center">
              <Monogram className="mx-auto mt-2 w-[min(62vw,300px)] lg:absolute lg:right-6 lg:top-1/2 lg:mx-0 lg:mt-0 lg:w-[min(51.5vw,790px)] lg:-translate-y-1/2" />
              <div className="relative mt-5 flex flex-col items-center text-center lg:mt-0 lg:items-start lg:pb-6 lg:pt-8 lg:text-left">{intro}</div>
            </div>
            <div className="mt-8 lg:mt-5">
              <Rail pieces={rail} />
            </div>
          </>
        )}
      </section>
      {home.sections
        .filter((s) => s.on && stillOn(s.endsOn))
        .map((s) => (
          <Section key={s.id} s={s} {...data} />
        ))}
    </>
  );
}

function Section({ s, ...d }: { s: HomeSection } & HomeData) {
  switch (s.type) {
    case "facts":
      return <Facts />;
    case "pieces":
      return <Pieces s={s} products={d.products} />;
    case "offer":
      return <Offer s={s} />;
    case "types":
      return <Types s={s} {...d} />;
    case "spotlight":
      return <Spotlight s={s} products={d.products} />;
    case "brands":
      return <Brands s={s} products={d.products} />;
    case "fit":
      return <Fit s={s} />;
    case "story":
      return <Story s={s} />;
    case "reviews":
      return <Reviews s={s} reviews={d.reviews} />;
    case "grades":
      return <Grades s={s} />;
  }
}

function Head({ s, href, label }: { s: HomeSection; href?: string | null; label?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 lg:mb-12">
      <div className="max-w-4xl">
        <h2 className={h2}>{s.title}</h2>
        {s.text && <p className={clsx("mt-4 max-w-xl text-base lg:text-lg", quiet(s.tone))}>{s.text}</p>}
      </div>
      {href && (
        <Link href={href} className="flex min-h-11 items-center gap-2 whitespace-nowrap font-semibold hover:underline">
          {label} <Icon name="arrow_forward" size={20} />
        </Link>
      )}
    </div>
  );
}

const FACTS = [
  { title: "One of each", text: "We never restock. When it’s gone, it’s gone.", href: "/new-drops", link: "New drops" },
  { title: "Measured flat", text: "Real sizes in centimetres, not just the label.", href: "/about", link: "How we list" },
  { title: "UK delivery", text: "To England, Scotland, Wales and Northern Ireland.", href: "/shipping", link: "Delivery" },
  { title: "14 days to decide", text: "Change your mind after it arrives and send it back.", href: "/returns", link: "Returns" },
];

function Facts() {
  return (
    <section aria-label="Good to know" className="border-b border-outline-variant">
      <ul className="wrap grid grid-cols-2 lg:grid-cols-4">
        {FACTS.map((f) => (
          <li key={f.title} className="border-outline-variant py-7 max-lg:odd:border-r max-lg:odd:pr-4 max-lg:even:pl-4 max-lg:[&:nth-child(n+3)]:border-t lg:border-r lg:px-7 lg:py-9 lg:first:pl-0 lg:last:border-0 lg:last:pr-0">
            <h2 className="font-semibold leading-tight lg:text-lg">{f.title}</h2>
            <p className="mt-1.5 text-sm text-on-surface-variant lg:text-[15px]">{f.text}</p>
            <Link href={f.href} className="text-link mt-1 inline-block py-1.5 text-sm">
              {f.link}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Pieces({ s, products }: { s: HomeSection; products: Product[] }) {
  const found = piecesFor(s, products);
  // One piece leads with four beside it, then rows of four. Leftovers wait behind "See all".
  const lead = s.layout === "lead" && found.length >= 5;
  const shown = lead ? found.slice(0, found.length - ((found.length - 5) % 4)) : found;
  if (!shown.length)
    return s.source === "new" && !products.length ? (
      <section className={TONES.olive}>
        <div className="wrap grid lg:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col items-start justify-center py-14 lg:py-24">
            <h2 className={h2}>The first drop is on its way</h2>
            <p className="mt-5 max-w-md text-base lg:text-lg">
              There’ll be one of each piece, so it pays to be early. Leave your email and we’ll tell you when they land.
            </p>
            <ButtonLink href="#newsletter" variant="inverse" size="lg" className="mt-7">
              Tell me first
            </ButtonLink>
          </div>
          <div className="flat-dark flex justify-center pb-12 [--flat-panel:theme(colors.ink)] lg:items-center lg:py-14">
            <GarmentFlat category="sweatshirts-hoodies" className="h-64 w-auto lg:h-[440px]" />
          </div>
        </div>
      </section>
    ) : null;

  const href = seeAllHref(s);
  return (
    <section className={clsx("overflow-hidden py-12 lg:py-20", TONES[s.tone])}>
      <div className="wrap">
        <Head s={s} href={href} label={s.source === "new" ? `See all ${products.length}` : "See all"} />
      </div>
      {s.layout === "row" && shown.length > 3 ? (
        <ul className="flex snap-x gap-3 overflow-x-auto px-margin-mobile pb-2 [scrollbar-width:none] sm:gap-5 lg:px-[max(3rem,calc((100vw-1440px)/2+3rem))]">
          {shown.map((p) => (
            <li key={p.id} className="w-[62vw] max-w-[260px] flex-shrink-0 snap-center lg:w-[300px] lg:max-w-none">
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="wrap">
          {lead ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-10">
              {shown.map((p, i) => (
                <ProductCard key={p.id} product={p} lead={i === 0} />
              ))}
            </div>
          ) : (
            <ProductGrid products={shown} />
          )}
        </div>
      )}
    </section>
  );
}

function Offer({ s }: { s: HomeSection }) {
  if (!s.title) return null;
  const until = s.endsOn && new Date(s.endsOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <section className={clsx(s.tone === "light" && "border-b border-outline-variant", TONES[s.tone])}>
      <div className={clsx("grid", s.image && "lg:grid-cols-2")}>
        <div className={clsx("flex flex-col items-start justify-center py-14 lg:py-20", s.image ? "px-margin-mobile lg:pl-[max(3rem,calc((100vw-1440px)/2+3rem))] lg:pr-12" : "wrap w-full")}>
          <h2 className={clsx("headline max-w-5xl", { 1: "text-[clamp(2.25rem,10.5vw,3.5rem)]", 2: "text-[clamp(2rem,9vw,3.25rem)]", 3: "text-[clamp(1.75rem,7.5vw,2.75rem)]" }[lengthOf(s.title)], s.image || s.title.length > 24 ? "lg:text-5xl" : "lg:text-7xl")}>{s.title}</h2>
          {s.text && <p className={clsx("mt-5 max-w-xl whitespace-pre-line text-base lg:text-lg", quiet(s.tone))}>{s.text}</p>}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {s.button && (
              <ButtonLink href={s.href || "/products"} variant={s.tone === "light" ? "primary" : "inverse"} size="lg">
                {s.button}
              </ButtonLink>
            )}
            {s.code && <CopyCode code={s.code} />}
          </div>
          {(s.code || until) && (
            <p className={clsx("mt-5 text-[15px]", quiet(s.tone))}>
              {[s.code && "Enter the code at checkout.", until && `Ends at midnight on ${until}.`].filter(Boolean).join(" ")}
            </p>
          )}
        </div>
        {s.image && (
          <div className="relative min-h-[90vw] sm:min-h-[60vw] lg:min-h-[560px]">
            <Image src={s.image.url} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}

function Types({ s, categories, products }: { s: HomeSection } & HomeData) {
  const types = allCategories(categories, products);
  // Two wide tiles over rows of four, when there are enough to fill them.
  const wide = types.length % 4 === 2;
  return (
    <section className={clsx("py-12 lg:py-20", TONES[s.tone])}>
      <div className="wrap">
        <Head s={types.some((c) => c.count) ? s : { ...s, title: "What we collect", text: "Each one opens when its first piece lands." }} />
        <ul className={clsx("grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:gap-y-10", wide || types.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {types.map((c, i) => (
            <li key={c.slug} className={wide && i < 2 ? "lg:col-span-2" : undefined}>
              <CategoryTile {...c} wide={wide && i < 2} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Spotlight({ s, products }: { s: HomeSection; products: Product[] }) {
  const p = spotlightPiece(s, products);
  if (!p) return null;
  const sizes = (Object.keys(MEASUREMENT_LABELS) as MeasurementKey[]).filter((k) => p.measurements[k]).slice(0, 4);
  return (
    <section className={TONES[s.tone]}>
      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        <Link href={`/products/${p.slug}`} aria-hidden="true" tabIndex={-1} className="group relative block aspect-[4/5] overflow-hidden lg:aspect-auto lg:min-h-[820px]">
          {p.images[0] ? (
            <Image src={p.images[0].url} alt="" fill sizes="(min-width: 1024px) 54vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
          ) : (
            <span className={clsx("flex h-full items-center justify-center p-10", s.tone === "light" ? "flat" : "flat-dark")}>
              <GarmentFlat category={p.category} className="h-full w-full" />
            </span>
          )}
        </Link>
        <div className="flex flex-col justify-center px-margin-mobile py-12 lg:py-20 lg:pl-16 lg:pr-[max(3rem,calc((100vw-1440px)/2+3rem))]">
          {s.title && <p className={clsx("text-base lg:text-lg", quiet(s.tone))}>{s.title}</p>}
          <h2 className="headline mt-3 text-[1.75rem] lg:text-[2.75rem]">{p.title}</h2>
          <p className={clsx("mt-5 line-clamp-4 max-w-lg text-base lg:text-lg", quiet(s.tone))}>{s.text || p.description}</p>
          {sizes.length > 0 && (
            <dl className="mt-9 grid max-w-lg grid-cols-2">
              {sizes.map((k) => (
                <div key={k} className="flex flex-col-reverse border-t border-[color:color-mix(in_srgb,currentColor_30%,transparent)] py-4">
                  <dt className={quiet(s.tone)}>{MEASUREMENT_LABELS[k]}</dt>
                  <dd className="headline text-[1.75rem] tabular-nums lg:text-3xl">
                    {p.measurements[k]}
                    <span className="ml-1 font-body text-base font-normal tracking-normal">cm</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className={clsx("mt-5 max-w-lg", quiet(s.tone))}>
            Label size {p.sizeLabel}. {p.condition} condition. {p.flaws.length ? `Flaws: ${p.flaws.join("; ")}.` : "No flaws listed."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink href={`/products/${p.slug}`} variant={s.tone === "light" ? "primary" : "inverse"} size="lg">
              See this piece
            </ButtonLink>
            <Price product={p} className="font-display text-2xl font-semibold" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Brands({ s, products }: { s: HomeSection; products: Product[] }) {
  const brands = brandsIn(products).slice(0, 14);
  if (brands.length < 3) return null;
  return (
    <section className={clsx("py-12 lg:py-20", TONES[s.tone])}>
      <div className="wrap">
        <Head s={s} />
        <ul className="border-t border-[color:color-mix(in_srgb,currentColor_30%,transparent)] lg:columns-2 lg:gap-12">
          {brands.map((b) => (
            <li key={b.name} className="break-inside-avoid border-b border-[color:color-mix(in_srgb,currentColor_30%,transparent)]">
              <Link href={`/search?q=${encodeURIComponent(b.name)}`} className="group flex min-h-16 items-center justify-between gap-6 py-3 lg:py-4">
                <span className="headline text-xl transition-transform duration-300 group-hover:translate-x-3 lg:text-[1.75rem]">{b.name}</span>
                <span className={clsx("flex items-center gap-3 whitespace-nowrap", quiet(s.tone))}>
                  {b.count} {b.count === 1 ? "piece" : "pieces"} <Icon name="arrow_forward" size={20} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Same word, same size, three widths: what a label tells you about fit. */
function Fit({ s }: { s: HomeSection }) {
  return (
    <section className={TONES[s.tone]}>
      <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <div aria-hidden="true" className="grid gap-7 overflow-hidden lg:gap-9">
          {["62%", "92%", "125%"].map((w) => (
            <div key={w} className="w-max">
              <span className="-ml-[0.05em] block font-widths text-[4rem] font-extrabold leading-[0.85] tracking-[-0.03em] sm:text-8xl lg:text-[6.5rem]" style={{ fontStretch: w }}>
                Large
              </span>
              <span className={clsx("mt-4 flex h-3 items-center border-x-2 border-current", s.tone === "light" ? "text-accent" : "text-accent-light")}>
                <span className="h-0.5 w-full bg-current" />
              </span>
            </div>
          ))}
        </div>
        <div>
          <h2 className={h2}>{s.title}</h2>
          <p className={clsx("mt-6 max-w-lg text-base lg:text-lg", quiet(s.tone))}>{s.text}</p>
          <ol className="mt-8 max-w-lg">
            {["Lay something you already like flat.", "Measure it pit to pit, then top to hem.", "Compare it with the numbers on the page."].map((t, i) => (
              <li key={t} className="flex items-baseline gap-5 border-t border-[color:color-mix(in_srgb,currentColor_30%,transparent)] py-4 text-base lg:text-lg last:border-b">
                <span className={clsx("font-display font-bold tabular-nums", s.tone === "light" ? "text-accent" : "text-accent-light")}>{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Story({ s }: { s: HomeSection }) {
  if (!s.title) return null;
  return (
    <section className={TONES[s.tone]}>
      <div className={clsx("grid", s.image && "lg:grid-cols-[1fr_1.15fr]")}>
        {s.image && (
          <div className="relative aspect-[4/5] sm:aspect-[4/3] lg:order-2 lg:aspect-auto lg:min-h-[720px]">
            <Image src={s.image.url} alt="" fill sizes="(min-width: 1024px) 54vw, 100vw" className="object-cover" />
          </div>
        )}
        <div className={clsx("flex flex-col items-start justify-center py-14 lg:py-24", s.image ? "px-margin-mobile lg:pl-[max(3rem,calc((100vw-1440px)/2+3rem))] lg:pr-16" : "wrap w-full")}>
          <h2 className={clsx(h2, "max-w-5xl")}>{s.title}</h2>
          {s.text && <p className={clsx("mt-6 max-w-xl whitespace-pre-line text-base lg:text-lg", quiet(s.tone))}>{s.text}</p>}
          {s.button && (
            <ButtonLink href={s.href || "/about"} variant={s.tone === "light" ? "secondary" : "inverse"} size="lg" className="mt-8">
              {s.button}
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  );
}

function Reviews({ s, reviews }: { s: HomeSection; reviews: PublicReview[] }) {
  if (!reviews.length) return null;
  const { count, average } = summarise(reviews);
  // Always the latest three, whatever they say. Choosing the best would mislead.
  return (
    <section className={clsx("py-12 lg:py-20", TONES.light)}>
      <div className="wrap grid gap-10 lg:grid-cols-[minmax(260px,1fr)_3fr] lg:gap-14">
        <div>
          <h2 className="headline text-[1.75rem] lg:text-4xl">{s.title}</h2>
          <p className="mt-6 headline text-5xl tabular-nums">{average}</p>
          <p className="mt-2 text-accent">
            <Stars rating={average} size={22} />
          </p>
          <p className="mt-2 text-on-surface-variant">
            From {count} {count === 1 ? "review" : "reviews"}, all on real orders
          </p>
          <Link href="/reviews" className="text-link mt-3 inline-block py-2 font-semibold">
            Read every review
          </Link>
        </div>
        <ul className="grid gap-10 md:grid-cols-3 md:gap-6">
          {reviews.slice(0, 3).map((r) => (
            <li key={r.id}>
              <ReviewCard review={r} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Grades({ s }: { s: HomeSection }) {
  return (
    <section className={clsx("py-12 lg:py-20", TONES.light)}>
      <div className="wrap">
        <h2 className={clsx(h2, "max-w-4xl")}>
          {/* Each sentence keeps to its own line where it fits. */}
          {s.title.split(/(?<=[.!?]) /).map((line, i) => (
            <span key={i} className="inline-block">
              {line}&nbsp;
            </span>
          ))}
        </h2>
        <dl className="mt-10 grid gap-px bg-outline-variant md:grid-cols-3">
          {CONDITION_GUIDE.map((c, i) => (
            <div key={c.label} className="flex flex-col bg-background py-6 md:px-7 md:first:pl-0 md:last:pr-0">
              {/* Three marks for the best grade, one for the most worn. */}
              <span aria-hidden="true" className="mb-6 flex gap-1.5 md:mb-14">
                {[0, 1, 2].map((n) => (
                  <span key={n} className={n < 3 - i ? "h-2 w-9 bg-accent" : "h-2 w-9 bg-surface-container-high"} />
                ))}
              </span>
              <dt className="font-display text-xl font-semibold">{c.label}</dt>
              <dd className="mt-2 max-w-xs text-on-surface-variant">{c.meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
