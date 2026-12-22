import Image from "next/image";
import Link from "next/link";

export function CategoryTile({ slug, title, count, cover }: { slug: string; title: string; count: number; cover: string | null }) {
  return (
    <Link href={`/category/${slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden bg-ink">
        {cover && (
          <Image src={cover} alt="" fill sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
      </div>
      <p className="mt-3 flex items-baseline justify-between gap-2 font-semibold">
        {title} <span className="text-sm font-normal text-on-surface-variant">{count}</span>
      </p>
    </Link>
  );
}
