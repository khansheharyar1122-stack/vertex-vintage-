const emulators = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1";

// Payment pages, emails and search engines all use this address. On Vercel, a missing, localhost
// or *.vercel.app value falls back to the shop's own domain.
if (process.env.VERCEL && !/^https:\/\/(?!localhost|127\.|[^/]*\.vercel\.app)/.test(process.env.NEXT_PUBLIC_SITE_URL ?? ""))
  process.env.NEXT_PUBLIC_SITE_URL = "https://www.vertexvintage.com";

const dev = process.env.NODE_ENV === "development";
const env = process.env;
const list = (...x) => x.flat().filter(Boolean).join(" ");
const local = emulators ? ["http://127.0.0.1:*", "ws://127.0.0.1:*"] : [];
const ga = env.NEXT_PUBLIC_GA_ID && ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"];
const meta = env.NEXT_PUBLIC_META_PIXEL_ID && ["https://connect.facebook.net", "https://www.facebook.com"];
const tiktok = env.NEXT_PUBLIC_TIKTOK_PIXEL_ID && ["https://analytics.tiktok.com"];

// Limits where scripts load from and where data can be sent. Inline scripts
// are allowed because Next needs them on pages served from cache; a nonce
// would make every page dynamic.
const csp = [
  "default-src 'self'",
  `script-src ${list("'self' 'unsafe-inline'", dev && "'unsafe-eval'", "https://apis.google.com", ga, meta, tiktok)}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src ${list("'self' data: blob: https://firebasestorage.googleapis.com", local, ga, meta, tiktok)}`,
  `connect-src ${list("'self' https://*.googleapis.com", dev && "ws:", local, ga, meta, tiktok)}`,
  `frame-src ${list("'self'", local, env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN && `https://${env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}`)}`,
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      ...(emulators ? [{ protocol: "http", hostname: "127.0.0.1", port: "9199" }] : []),
    ],
    formats: ["image/avif", "image/webp"],
    // Photos never change once uploaded, so optimised copies can be kept.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // One address for search engines. The API stays reachable on both, for scheduled jobs and payment webhooks.
  async redirects() {
    if (!process.env.VERCEL || process.env.NEXT_PUBLIC_SITE_URL !== "https://www.vertexvintage.com") return [];
    return [
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "vertex-vintage.vercel.app" }],
        destination: "https://www.vertexvintage.com/:path",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          {
            key: "Content-Security-Policy",
            value: csp,
          },
        ],
      },
      // Order links carry a private token; never pass it on.
      { source: "/api/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
