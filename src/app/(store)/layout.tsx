import { BagDrawer } from "@/components/BagDrawer";
import { Consent } from "@/components/Consent";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Streamed } from "@/components/PageWrap";
import { menuCategories } from "@/lib/menu";
import { homeOf } from "@/lib/home";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), menuCategories()]);
  return (
    <>
      <Header announcement={settings.announcement} announcementHref={settings.announcementHref} sale={homeOf(settings).saleInMenu} categories={categories} />
      <main id="main" className="min-h-[60vh]">
        <Streamed>{children}</Streamed>
      </main>
      <Footer settings={settings} />
      <BagDrawer />
      <Consent />
    </>
  );
}
