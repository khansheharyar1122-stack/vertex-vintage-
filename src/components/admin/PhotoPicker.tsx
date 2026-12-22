"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Notice } from "@/components/Notice";
import { Icon } from "@/components/Icon";
import { uploadPhoto } from "@/lib/upload-photo";
import type { ProductImage } from "@/types";

export function PhotoPicker({
  images,
  onChange,
  folder,
  max = 12,
  onBusy,
}: {
  images: ProductImage[];
  onChange: (update: (now: ProductImage[]) => ProductImage[]) => void;
  folder: string;
  max?: number;
  onBusy?: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function add(files: File[]) {
    const room = max - images.length;
    setError(files.length > room ? `You can have ${max} ${max === 1 ? "photo" : "photos"}, so only the first ${room} were added.` : null);
    const batch = files.slice(0, room);
    setLeft(batch.length);
    onBusy?.(true);
    // One at a time: phones on mobile data cope better, and order is kept.
    for (const file of batch) {
      try {
        const image = await uploadPhoto(file, folder);
        onChange((now) => [...now, image]);
      } catch (err) {
        const denied = (err as { code?: string }).code === "storage/unauthorized";
        setError(
          denied
            ? "Your account isn’t allowed to upload photos."
            : (err as { code?: string }).code
              ? "A photo didn’t upload. Check your connection and add it again."
              : (err as Error).message
        );
      }
      setLeft((n) => n - 1);
    }
    onBusy?.(false);
  }

  const move = (i: number, by: number) =>
    onChange((now) => {
      const next = [...now];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((img, i) => (
          <li key={img.path}>
            <div className="relative aspect-[4/5] bg-surface-container">
              <Image src={img.url} alt={`Photo ${i + 1}`} fill sizes="(min-width: 640px) 200px, 50vw" className="object-cover" />
              {i === 0 && max > 1 && <span className="absolute left-0 top-0 bg-ink px-2 py-1 text-xs font-semibold text-bone">Main</span>}
            </div>
            <div className="flex justify-between">
              {max > 1 && (
                <>
                  <IconButton label={`Move photo ${i + 1} earlier`} icon="arrow_back" disabled={i === 0} onClick={() => move(i, -1)} />
                  <IconButton label={`Move photo ${i + 1} later`} icon="arrow_forward" disabled={i === images.length - 1} onClick={() => move(i, 1)} />
                </>
              )}
              <IconButton label={`Remove photo ${i + 1}`} icon="delete" onClick={() => onChange((now) => now.filter((x) => x.path !== img.path))} />
            </div>
          </li>
        ))}
        {images.length < max && (
          <li>
            <button
              type="button"
              disabled={left > 0}
              onClick={() => input.current?.click()}
              className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 border border-dashed border-outline text-sm font-semibold hover:border-on-surface"
            >
              <Icon name="add" />
              <span role="status">{left > 0 ? `Uploading, ${left} left…` : max === 1 ? "Add photo" : "Add photos"}</span>
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        // Naming the types makes an iPhone convert its HEIC photos to JPEG.
        accept="image/jpeg,image/png,image/webp"
        multiple={max > 1}
        className="hidden"
        aria-label="Choose photos"
        onChange={(e) => {
          add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {error && (
        <Notice tone="error" className="mt-3">
          {error}
        </Notice>
      )}
    </div>
  );
}

function IconButton({ label, icon, ...props }: { label: string; icon: "arrow_back" | "arrow_forward" | "delete" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} className="flex h-11 w-11 items-center justify-center disabled:opacity-25" {...props}>
      <Icon name={icon} size={20} />
    </button>
  );
}
