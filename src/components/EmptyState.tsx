import { GarmentFlat, hasFlat } from "./GarmentFlat";

export function EmptyState({
  title,
  children,
  action,
  art = "jackets",
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  /** Category whose drawing to show. */
  art?: string;
}) {
  return (
    <div className="grid items-center gap-2 bg-surface-container-low sm:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col items-start gap-3 p-6 sm:p-10 lg:p-14">
        <p className="headline text-2xl lg:text-4xl">{title}</p>
        {children && <div className="max-w-md text-on-surface-variant lg:text-lg">{children}</div>}
        {action && <div className="mt-3 flex flex-wrap gap-3">{action}</div>}
      </div>
      <div className="flat flex justify-center px-10 pb-8 sm:py-10">
        <GarmentFlat category={hasFlat(art) ? art : "jackets"} className="h-52 w-auto sm:h-72 lg:h-80" />
      </div>
    </div>
  );
}
