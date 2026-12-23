import { BagDrawer } from "@/components/BagDrawer";
import { Consent } from "@/components/Consent";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { homeOf } from "@/lib/home";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <Header announcement={settings.announcement} announcementHref={settings.announcementHref} sale={homeOf(settings).saleInMenu} />
      <main id="main" className="min-h-[60vh]">
        {children}
      </main>
      <Footer settings={settings} />
      <BagDrawer />
      <Consent />
    </>
  );
}
