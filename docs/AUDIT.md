# Trendora audit and conversion

## What we started with

The GitHub repository was empty, so the supplied ZIP was the only source. It is kept unchanged in the first commit, except for an unrelated 2.3 MB car video.

**Kept:** Next.js App Router, TypeScript, Tailwind tokens, Firebase Auth, bag and wishlist stores, the server-side order idea, and the page structure.

| Problem found | What was done |
| --- | --- |
| Invented ratings, customer numbers and brand claims | Removed |
| Newsletter form said "success" without saving anything | Sign-ups are now stored |
| Mock products and a demo promo code | Removed. An empty shop says it is empty |
| Product images were grey placeholder tiles | Removed. Photos come from the admin |
| Stock by size and quantity | Replaced: every piece is one of one |
| No online payment | Stripe and PayPal, confirmed on the server |
| No admin pages | Built |
| Promo codes readable by anyone | Private, checked on the server |
| Order history kept only in the browser | Stored on the server, with private links for guests |
| Checkout read the whole catalogue | Reads only the pieces being bought |
| Home and product pages frozen at build time | Refreshed from live stock |
| Structured data wasn't escaped (script injection risk) | Escaped |
| Next.js 14.2 has unpatched critical flaws in its image optimiser | Moved to 15.5.31 |

## Data

| Collection | Browser can | Holds |
| --- | --- | --- |
| `products` | read published | Pieces, SKU `VTX-00001` upwards |
| `categories`, `settings/store` | read | Categories, delivery, contact and legal details |
| `users/{uid}` | own profile, never the role | Accounts |
| `orders`, `holds`, `coupons`, `subscribers`, `rateLimits`, `counters`, `adminLog` | nothing | Written and read by the server |

## Not done

- No courier integration. Tracking is typed in by hand.
- Newsletter addresses are collected, and people can remove themselves at `/unsubscribe`, but there's no tool here for sending newsletters.
- Admin accounts have no two-step sign-in.
- Uptime monitoring, error alerts and database backups have to be switched on. See `docs/DEPLOYMENT.md`.
- Stripe, PayPal and email have only been tested against local stand-ins. Test them with sandbox accounts before launch.
- There are no browser tests in the repository.
