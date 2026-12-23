import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { GarmentFlat } from "@/components/GarmentFlat";
import { Price } from "@/components/Price";
import { CATEGORY_PRESETS } from "@/lib/categories";

/*
 * The shop as a clothes rail. A photo is clipped to its hanger, and a piece
 * without one hangs as a drawing. A short rail is finished with bare hangers.
 */
const SPACES = 7;

function Hanger({ clips }: { clips?: boolean }) {
  return (
    <svg viewBox="0 0 200 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="relative z-10 block w-full text-bone">
      <path d="M100 34V26c0-5 9-6 9-14a9.5 9.5 0 0 0-19-1" />
      {clips ? (
        <>
          <path d="M22 42h156M100 34v8" />
          <path d="M34 36h14v26H34zM152 36h14v26h-14z" className="fill-ink" />
        </>
      ) : (
        <path d="M100 34 36 60h128L100 34Z" />
      )}
    </svg>
  );
}

const slot = "hang relative w-[58vw] max-w-[250px] flex-shrink-0 snap-start sm:w-[230px] lg:w-[clamp(210px,18.5vw,300px)] lg:max-w-none";

export function Rail({ pieces }: { pieces: Product[] }) {
  const bare = Math.max(0, SPACES - pieces.length);
  return (
    <div
      role="region"
      aria-label={pieces.length ? "On the rail now" : "What we collect"}
      tabIndex={0}
      className="relative overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]"
    >
      <ul className="relative flex w-max snap-x items-start gap-5 px-margin-mobile pb-10 lg:gap-9 lg:px-[max(3rem,calc((100vw-1440px)/2+3rem))] lg:pb-14">
        <li aria-hidden="true" className="absolute inset-x-0 top-[5px] h-[5px] bg-bone" />
        {pieces.map((p, i) => (
          <li key={p.id} className={slot} style={{ animationDelay: `${i * 70}ms` }}>
            <Link href={`/products/${p.slug}`} className="group block focus-visible:outline-offset-4">
              <Hanger clips={Boolean(p.images[0])} />
              {p.images[0] ? (
                <span className="relative -mt-[9%] block aspect-[4/5] overflow-hidden bg-ink-raised">
                  <Image src={p.images[0].url} alt="" fill priority={i < 4} sizes="(min-width: 1024px) 300px, 58vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                </span>
              ) : (
                <span className="flat -mt-[22%] block aspect-[4/5]">
                  <GarmentFlat category={p.category} className="h-full w-full" />
                </span>
              )}
              <span className="mt-3 flex items-start justify-between gap-4">
                <span className="line-clamp-2 font-semibold leading-snug group-hover:underline">{p.title}</span>
                <Price product={p} className="font-semibold" />
              </span>
              <span className="text-sm text-bone-muted">
                {p.sizeLabel}, {p.condition}
              </span>
            </Link>
          </li>
        ))}
        {pieces.length === 0
          ? CATEGORY_PRESETS.map((c, i) => (
              <li key={c.slug} className={slot} style={{ animationDelay: `${i * 70}ms` }}>
                <Hanger />
                <span className="flat -mt-[22%] block aspect-[4/5]">
                  <GarmentFlat category={c.slug} className="h-full w-full" />
                </span>
                <span className="mt-3 block text-bone-muted">{c.title}</span>
              </li>
            ))
          : Array.from({ length: bare }, (_, i) => (
              <li key={i} aria-hidden="true" className={`${slot} opacity-45`} style={{ animationDelay: `${(pieces.length + i) * 70}ms` }}>
                <Hanger />
              </li>
            ))}
      </ul>
    </div>
  );
}
