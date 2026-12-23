import Link from "next/link";
import { ButtonHTMLAttributes, ComponentProps, forwardRef } from "react";
import clsx from "clsx";

type Variant = "primary" | "secondary" | "inverse" | "inverse-outline" | "danger";
type Size = "sm" | "md" | "lg";

interface Style {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
}

const variants: Record<Variant, string> = {
  primary: "bg-ink text-bone border-ink hover:bg-ink-raised",
  secondary: "border-on-surface/70 text-on-surface hover:bg-ink hover:text-bone",
  inverse: "bg-bone text-ink border-bone hover:bg-white",
  "inverse-outline": "border-bone/60 text-bone hover:bg-bone hover:text-ink",
  danger: "border-error text-error hover:bg-error hover:text-white",
};

const sizes: Record<Size, string> = {
  sm: "text-sm px-3.5 py-2 min-h-10",
  md: "text-sm px-5 py-2.5 min-h-11",
  lg: "text-[15px] px-6 py-3 min-h-12",
};

const styles = ({ variant = "primary", size = "md", fullWidth, className }: Style) =>
  clsx(
    "inline-flex items-center justify-center gap-2 border text-center font-display font-semibold transition-colors duration-150 rounded-[2px]",
    "disabled:cursor-not-allowed disabled:opacity-45",
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className
  );

export const Button = forwardRef<HTMLButtonElement, Style & ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ variant, size, fullWidth, className, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={styles({ variant, size, fullWidth, className })} {...props} />
  )
);
Button.displayName = "Button";

/** A link that looks like a button. (A button inside a link is invalid HTML.) */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  ...props
}: Style & ComponentProps<typeof Link>) {
  return <Link className={styles({ variant, size, fullWidth, className })} {...props} />;
}
