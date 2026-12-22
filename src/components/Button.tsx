import { ButtonHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-dim disabled:opacity-40",
  secondary:
    "bg-transparent border border-outline text-on-surface hover:border-on-surface disabled:opacity-40",
  ghost: "bg-transparent text-on-surface hover:bg-surface-container disabled:opacity-40",
  danger: "bg-error-container text-on-error hover:opacity-90 disabled:opacity-40",
};

const sizeClasses: Record<Size, string> = {
  sm: "text-xs px-3 py-2",
  md: "text-sm px-5 py-3",
  lg: "text-sm px-6 py-4",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", fullWidth, className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={clsx(
          "font-display font-semibold uppercase tracking-wide transition-colors duration-150 rounded disabled:cursor-not-allowed",
          variantClasses[variant],
          sizeClasses[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
