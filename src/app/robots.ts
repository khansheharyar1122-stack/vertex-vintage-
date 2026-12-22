import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // Preview deployments shouldn't compete with the real shop in search.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/account", "/checkout", "/order-confirmation", "/search"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
