import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { GarmentFlat, hasFlat } from "./GarmentFlat";
import { Icon } from "./Icon";

/** A category with stock links to it. Without, the tile only says what we collect. */
export function CategoryTile({ slug, title, count, cover, wide }: { slug: string; title: string; count: number; cover: string | null; wide?: boolean }) {
  const inner = (
    <>
      <div className={clsx("relative aspect-[4/5] overflow-hidden bg-surface-container", wide && "lg:aspect-[8/7]")}>
        {cover ? (
          <Image src={cover} alt="" fill sizes={wide ? "50vw" : "(min-width: 1024px) 33vw, 50vw"} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className={clsx("flat flex h-full items-center justify-center p-[12%]", !hasFlat(slug) && "bg-ink")}>
            {hasFlat(slug) ? (
              <GarmentFlat category={slug} className="h-full w-full" />
            ) : (
              <Image src="/brand/mark.png" alt="" width={444} height={276} className="h-auto w-2/3" />
            )}
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 border-b border-current py-3">
        <span className="text-[15px] font-semibold leading-tight sm:text-base">{title}</span>
        {count > 0 && (
          <span className="flex items-center gap-2 text-sm">
            {count} <Icon name="arrow_forward" size={18} className="transition-transform group-hover:translate-x-1" />
          </span>
        )}
      </div>
    </>
  );
  return count > 0 ? (
    <Link href={`/category/${slug}`} className="group block">
      {inner}
    </Link>
  ) : (
    <div>{inner}</div>
  );
}
