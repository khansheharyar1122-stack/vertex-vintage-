import { PageWrap } from "@/components/PageWrap";
import { HelpNav } from "./HelpNav";
import { PageTitle } from "./PageTitle";

export function InfoPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <PageWrap>
      <PageTitle title={title}>{updated && <p className="text-base">Last updated {updated}</p>}</PageTitle>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-16">
        <HelpNav />
        <div className="prose-page min-w-0 [&>h2:first-child]:mt-0">{children}</div>
      </div>
    </PageWrap>
  );
}
