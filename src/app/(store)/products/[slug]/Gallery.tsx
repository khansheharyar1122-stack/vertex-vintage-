"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import clsx from "clsx";
import { Icon } from "@/components/Icon";

/** Swipe on a phone, scroll on a desktop. Every photo is reachable by both. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  if (!images.length)
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-surface-container text-outline">
        <Icon name="image" size={48} />
      </div>
    );

  return (
    <div className="-mx-margin-mobile lg:mx-0">
      <div
        ref={track}
        role="region"
        aria-label="Photos"
        tabIndex={0}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible"
      >
        {images.map((src, i) => (
          <div
            key={src}
            className={clsx(
              "relative aspect-[4/5] w-full flex-shrink-0 snap-center bg-surface-container",
              // First photo runs full width; so does a leftover last one.
              (i === 0 || (i === images.length - 1 && i % 2 === 1)) && "lg:col-span-2"
            )}
          >
            <Image
              src={src}
              alt={`${title}, photo ${i + 1} of ${images.length}`}
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className="flex justify-center pt-1 lg:hidden">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === current}
              onClick={() => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" })}
              className="flex h-9 w-7 items-center justify-center"
            >
              <span className={clsx("h-2 w-2 rounded-full", i === current ? "bg-ink" : "bg-outline-variant")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
