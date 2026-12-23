import { HelpNav } from "./HelpNav";
import { PageTitle } from "./PageTitle";

export function InfoPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="wrap pb-20">
      <PageTitle title={title}>{updated && <p className="text-base">Last updated {updated}</p>}</PageTitle>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-16">
        <HelpNav />
        <div className="prose-page min-w-0 [&>h2:first-child]:mt-0">{children}</div>
      </div>
    </div>
  );
}
