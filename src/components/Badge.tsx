import clsx from "clsx";

type Tone = "accent" | "neutral" | "error" | "outline";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const tones: Record<Tone, string> = {
    accent: "bg-accent text-on-accent",
    neutral: "bg-surface-container-high text-on-surface",
    error: "bg-error-container text-on-error",
    outline: "border border-outline-variant text-on-surface-variant",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[10px] font-display font-semibold uppercase tracking-wider",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
