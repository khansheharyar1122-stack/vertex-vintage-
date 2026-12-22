import clsx from "clsx";

/** Inline status message. Errors are announced to screen readers at once. */
export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "error" | "success";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "rounded-[2px] border px-4 py-3 text-sm",
        tone === "error" && "border-error/40 bg-error-container text-error",
        tone === "success" && "border-accent/50 bg-surface-container-lowest text-accent",
        tone === "info" && "border-outline-variant bg-surface-container-lowest text-on-surface",
        className
      )}
    >
      {children}
    </div>
  );
}
