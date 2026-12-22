import clsx from "clsx";

export function Icon({
  name,
  className,
  size = 24,
  style,
}: {
  name: string;
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={clsx("icon select-none", className)}
      style={{ fontSize: size, ...style }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
