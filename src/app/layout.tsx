import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";

// Self-hosted, so visitors' browsers never contact a font service.
const hanken = localFont({
  src: "../fonts/hanken-grotesk-latin.woff2",
  variable: "--font-hanken",
  weight: "100 900",
  display: "swap",
});
const bodoni = localFont({
  src: "../fonts/bodoni-moda-latin.woff2",
  variable: "--font-bodoni",
  weight: "400 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
// Only for the "Large, Large, Large" artwork, which needs a font with widths.
const archivo = localFont({
  src: "../fonts/archivo-latin-wdth.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  preload: false,
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const description =
  "One-off vintage streetwear, delivered across the UK. Every piece is measured, graded and photographed, flaws included.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | ${TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_GB",
    // Title and description come from each page.
    images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image" },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined },
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${hanken.variable} ${bodoni.variable} ${archivo.variable}`}>
      <body>{children}</body>
    </html>
  );
}
