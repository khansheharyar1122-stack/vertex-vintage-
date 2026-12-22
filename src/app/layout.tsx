import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.trendora.pk"),
  title: {
    default: "Trendora Athletics | Style, Comfort, You",
    template: "%s | Trendora Athletics",
  },
  description:
    "Technical apparel and performance garments engineered for movement and disciplined lifestyle. Nationwide cash on delivery across Pakistan.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      {/* eslint-disable @next/next/no-page-custom-font --
          This rule targets Pages Router's pages/_document.js; it false-positives
          here because App Router's documented pattern is <link> tags in
          app/layout.tsx. See https://nextjs.org/docs/app/building-your-application/optimizing/fonts */}
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Hanken+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
        <style>{`
          :root {
            --font-space-grotesk: "Space Grotesk", sans-serif;
            --font-hanken-grotesk: "Hanken Grotesk", sans-serif;
          }
        `}</style>
      </head>
      {/* eslint-enable @next/next/no-page-custom-font */}
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <CartDrawer />
      </body>
    </html>
  );
}
