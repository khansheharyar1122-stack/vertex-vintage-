export function InfoPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="headline text-4xl sm:text-5xl lg:text-6xl">{title}</h1>
      {updated && <p className="mt-3 text-sm text-on-surface-variant">Last updated {updated}</p>}
      <div className="prose-page mt-8">{children}</div>
    </div>
  );
}
