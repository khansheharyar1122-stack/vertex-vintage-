"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { GarmentFlat } from "@/components/GarmentFlat";

/** Swipe on a phone, scroll on a desktop. Every photo is reachable by both. */
export function Gallery({ images, title, category }: { images: string[]; title: string; category: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  // The other photos wait for the first, which would otherwise share its
  // bandwidth with them on a slow phone. The timer covers a photo that fails.
  const [showRest, setShowRest] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShowRest(true), 4000);
    return () => clearTimeout(t);
  }, []);

  if (!images.length)
    return (
      <div className="flat flex aspect-[4/5] items-center justify-center bg-surface-container p-[14%]">
        <GarmentFlat category={category} className="h-full w-full" />
      </div>
    );

  return (
    <div className="-mx-margin-mobile md:mx-0">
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
            {(i === 0 || showRest) && (
              <Image
                src={src}
                alt={`${title}, photo ${i + 1} of ${images.length}`}
                fill
                priority={i === 0}
                onLoad={i === 0 ? () => setShowRest(true) : undefined}
                sizes={
                  i === 0 || images.length % 2 === 0 && i === images.length - 1
                    ? "(min-width: 1024px) 55vw, (min-width: 768px) 48vw, 100vw"
                    : "(min-width: 1024px) 28vw, (min-width: 768px) 48vw, 100vw"
                }
                className="object-cover"
              />
            )}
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
