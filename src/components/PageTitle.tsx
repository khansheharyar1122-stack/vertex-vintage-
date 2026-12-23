/** The opening of every inner shop page. */
export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 border-b border-on-surface pb-6 pt-10 lg:mb-10 lg:grid lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-10 lg:pb-8 lg:pt-16">
      <h1 className="headline text-[clamp(2.25rem,8.5vw,3.5rem)] lg:text-[clamp(3.5rem,5.6vw,5.25rem)]">{title}</h1>
      {children && <div className="mt-4 max-w-md text-on-surface-variant lg:mb-1.5 lg:mt-0 lg:text-lg">{children}</div>}
    </div>
  );
}
