import clsx from "clsx";

const tones = {
  ink: "bg-ink text-bone",
  paper: "bg-bone text-ink",
  accent: "bg-accent text-on-accent",
  muted: "bg-surface-container text-on-surface",
  error: "bg-error-container text-error",
};
export type BadgeTone = keyof typeof tones;

export function Badge({
  children,
  tone = "muted",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-[2px] px-2 py-1 text-xs font-semibold leading-none",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
