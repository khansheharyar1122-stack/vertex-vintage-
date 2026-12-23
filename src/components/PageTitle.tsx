/** The opening of every inner shop page. */
export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 border-b border-outline-variant pb-5 pt-8 lg:mb-10 lg:grid lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-10 lg:pb-7 lg:pt-14">
      <h1 className="headline text-[2rem] sm:text-4xl lg:text-[3.25rem]">{title}</h1>
      {children && <div className="mt-2.5 max-w-md text-on-surface-variant lg:mb-1.5 lg:mt-0">{children}</div>}
    </div>
  );
}
