"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import clsx from "clsx";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "One Size"];
const COLORS = [
  { name: "Matte Black", hex: "#1c1c1c" },
  { name: "Carbon Grey", hex: "#4a4a4a" },
  { name: "Onyx Black", hex: "#141414" },
  { name: "Olive", hex: "#4b4d34" },
  { name: "Navy", hex: "#1b2230" },
  { name: "White", hex: "#f2f2f2" },
  { name: "Stealth Grey", hex: "#6b6b6b" },
];

export function ProductFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeSizes = searchParams.get("sizes")?.split(",").filter(Boolean) ?? [];
  const activeColors = searchParams.get("colors")?.split(",").filter(Boolean) ?? [];
  const onSale = searchParams.get("sale") === "1";
  const inStock = searchParams.get("inStock") === "1";

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  function toggleInList(key: string, current: string[], value: string) {
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    updateParam(key, next.length ? next.join(",") : null);
  }

  function clearAll() {
    router.push(pathname);
  }

  const activeCount =
    activeSizes.length + activeColors.length + (onSale ? 1 : 0) + (inStock ? 1 : 0);

  return (
    <aside className="w-full lg:w-60 lg:flex-shrink-0">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
          Attributes
        </p>
        {activeCount > 0 && (
          <button
            onClick={clearAll}
            className="text-[11px] font-medium uppercase tracking-wide text-accent"
          >
            Clear All ({activeCount})
          </button>
        )}
      </div>

      <div className="mb-6">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
          Availability
        </p>
        <label className="flex items-center gap-2 py-1 text-sm text-on-surface">
          <input
            type="checkbox"
            checked={inStock}
            onChange={() => updateParam("inStock", inStock ? null : "1")}
            className="accent-accent"
          />
          In Stock
        </label>
        <label className="flex items-center gap-2 py-1 text-sm text-on-surface">
          <input
            type="checkbox"
            checked={onSale}
            onChange={() => updateParam("sale", onSale ? null : "1")}
            className="accent-accent"
          />
          On Sale
        </label>
      </div>

      <div className="mb-6">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
          Technical Sizing
        </p>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((size) => (
            <button
              key={size}
              onClick={() => toggleInList("sizes", activeSizes, size)}
              className={clsx(
                "rounded-sm border px-3 py-1.5 text-xs font-semibold",
                activeSizes.includes(size)
                  ? "border-accent bg-accent text-on-accent"
                  : "border-outline-variant text-on-surface hover:border-on-surface"
              )}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
          Color Palette
        </p>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((color) => (
            <button
              key={color.name}
              onClick={() => toggleInList("colors", activeColors, color.name)}
              title={color.name}
              className={clsx(
                "h-7 w-7 rounded-full border-2",
                activeColors.includes(color.name) ? "border-accent" : "border-transparent"
              )}
              style={{ backgroundColor: color.hex }}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
