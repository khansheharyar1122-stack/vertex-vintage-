"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";

/** The whole photo, uncropped, over the page. Arrow keys and Escape work. */
export function PhotoViewer({
  images,
  title,
  at,
  onChange,
}: {
  images: string[];
  title: string;
  at: number | null;
  onChange: (at: number | null) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = at !== null;

  // A native modal dialog gives us the focus trap and Escape key.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const many = images.length > 1;
  const go = (by: number) => at !== null && onChange((at + by + images.length) % images.length);
  const button = "flex h-12 w-12 items-center justify-center rounded-full bg-ink/70 text-bone hover:bg-ink-raised";

  return (
    <dialog
      ref={ref}
      aria-label="Photo viewer"
      onClose={() => onChange(null)}
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-ink text-bone"
    >
      {at !== null && (
        <>
          <Image key={images[at]} src={images[at]} alt={`${title}, photo ${at + 1} of ${images.length}`} fill sizes="100vw" className="object-contain" />
          <button type="button" aria-label="Close" onClick={() => onChange(null)} className={`${button} absolute right-3 top-3`}>
            <Icon name="close" />
          </button>
          {many && (
            <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-4">
              <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={button}>
                <Icon name="arrow_back" />
              </button>
              <span aria-live="polite" className="rounded-full bg-ink/70 px-3 py-1 tabular-nums">
                {at + 1} of {images.length}
              </span>
              <button type="button" aria-label="Next photo" onClick={() => go(1)} className={button}>
                <Icon name="arrow_forward" />
              </button>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
