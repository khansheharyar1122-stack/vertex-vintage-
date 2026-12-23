import clsx from "clsx";
import { formatGBP } from "@/lib/format";
import { niceMax } from "@/lib/nice-max";

export interface Bar {
  /** Full name of the day, week or month. */
  label: string;
  pence: number;
}

export function SalesChart({ bars, className }: { bars: Bar[]; className?: string }) {
  const max = niceMax(Math.max(0, ...bars.map((b) => b.pence)));
  const ends = [bars[0], bars[Math.floor((bars.length - 1) / 2)], bars[bars.length - 1]];
  return (
    <figure className={className}>
      <div className="grid grid-cols-[auto_1fr] gap-x-3">
        <div aria-hidden="true" className="flex h-48 flex-col justify-between text-right text-xs tabular-nums text-on-surface-variant [&>:first-child]:-translate-y-1/2 [&>:last-child]:translate-y-1/2">
          <span>{formatGBP(max)}</span>
          <span>{formatGBP(max / 2)}</span>
          <span>£0</span>
        </div>
        <div className="relative h-48 border-b border-outline">
          <span className="absolute inset-x-0 top-0 border-t border-outline-variant/70" />
          <span className="absolute inset-x-0 top-1/2 border-t border-outline-variant/70" />
          <ul aria-label="Money in" className="relative flex h-full gap-[2px]">
            {bars.map((b, i) => (
              <li key={b.label} tabIndex={0} aria-label={`${b.label}: ${formatGBP(b.pence)}`} className="group relative flex flex-1 items-end justify-center focus-visible:outline-offset-0">
                <span
                  className="w-full max-w-7 rounded-t bg-accent transition-colors group-hover:bg-ink group-focus:bg-ink"
                  style={{ height: `${(Math.max(b.pence, 0) / max) * 100}%`, minHeight: b.pence > 0 ? 3 : 0 }}
                />
                <span
                  className={clsx(
                    "pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-sm bg-ink px-2.5 py-1.5 text-sm text-bone group-hover:block group-focus:block",
                    i > bars.length / 2 ? "right-full mr-1" : "left-full ml-1"
                  )}
                >
                  <span className="block font-semibold tabular-nums">{formatGBP(b.pence)}</span>
                  <span className="text-xs text-bone-muted">{b.label}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <span />
        <div aria-hidden="true" className="flex justify-between pt-2 text-xs text-on-surface-variant">
          {(bars.length > 2 ? ends : bars).map((b) => (
            <span key={b.label}>{b.label}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}
