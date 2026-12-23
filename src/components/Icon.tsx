import clsx from "clsx";

// Inline SVGs replace the Material Symbols web font: nothing to download from a
// third party, and no flash of icon names while a font loads.
const PATHS = {
  instagram: "M7.500 3.500h9a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5-1.200h.01",
  tiktok: "M13.500 3.500v11.700a3.800 3.800 0 1 1-3.800-3.800M13.500 3.500c.3 2.900 2.300 4.900 5.200 5.200",
  facebook: "M16 3.500h-1.800a3.700 3.700 0 0 0-3.700 3.700v13.300M7.500 11.500h7.500",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.5 20.5c.8-3.8 3.7-6 7.5-6s6.700 2.200 7.500 6",
  favorite: "M12 20.200S3.500 15.300 3.500 9.300A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.600c0 6-8.500 10.900-8.500 10.900Z",
  shopping_bag: "M5 8h14l1 12.500H4L5 8Zm3.500 0V7a3.500 3.500 0 0 1 7 0v1",
  close: "m5.500 5.500 13 13m0-13-13 13",
  menu: "M3.500 7h17M3.500 12h17M3.500 17h17",
  image: "M4 5h16v14H4V5Zm0 11 4.500-4.500 4 4L15 13l5 4.500M15.500 9h.01",
  error: "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17Zm0 4.500v5m0 3h.01",
  check: "m5 12.500 4.500 4.500L19 7.500",
  chat: "M4 5h16v11h-8l-4.500 4v-4H4V5Z",
  visibility: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  visibility_off: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM4 4l16 16",
  arrow_forward: "M4 12h16m-6-6 6 6-6 6",
  arrow_back: "M20 12H4m6-6-6 6 6 6",
  delete: "M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7M10.500 10.500v6m3-6v6",
  add: "M12 5v14M5 12h14",
  tune: "M4 7h9m4 0h3M4 17h3m4 0h9M15 4.800v4.400M9 14.800v4.400",
  home: "M4 11 12 4l8 7v9h-5.500v-5.500h-5V20H4v-9Z",
  orders: "M4 8 12 4l8 4v8.500l-8 4-8-4V8Zm0 0 8 4m0 0 8-4m-8 4v8.500M8 6l8 4",
  tag: "M4 4h8l8 8-8 8-8-8V4Zm4 4h.01",
  chart: "M4 20h16M7 20v-7m5 7V5m5 15v-10",
  settings: "M4 7h9m4 0h3M4 17h3m4 0h9M15 4.800v4.400M9 14.800v4.400",
  ticket: "M4 7h16v3.500a1.800 1.800 0 0 0 0 3.500v3.500H4V14a1.800 1.800 0 0 0 0-3.500V7Zm10 0v10.500",
  grid: "M4 4h6.500v6.500H4V4Zm9.500 0H20v6.500h-6.500V4ZM4 13.500h6.500V20H4v-6.500Zm9.500 0H20V20h-6.500v-6.500Z",
  external: "M10 5H5v14h14v-5M13.500 5H19v5.500M19 5l-8.500 8.500",
  logout: "M10 5H5v14h5M10 12h10m-4-4 4 4-4 4",
  expand: "m6 9 6 6 6-6",
  star: "m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5Z",
  copy: "M9 9h11v11H9V9ZM15 9V4H4v11h5",
  layout: "M4 4h16v16H4V4Zm0 5.5h16M12 9.5V20",
  up: "m6 15 6-6 6 6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  className,
  size = 24,
  filled,
}: {
  name: IconName;
  className?: string;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={clsx("flex-shrink-0", className)}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
