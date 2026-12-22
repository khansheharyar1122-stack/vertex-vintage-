# Trendora Athletics — E-Commerce Rebuild

Next.js 14 (App Router) + TypeScript + Tailwind, rebuilt from the approved static
mockups into a real application. Design tokens (colors, fonts, spacing) were
extracted directly from the original mockups' own Tailwind config — nothing
about the visual identity was reinvented.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your Firebase project credentials
npm run dev
```

The app runs and is fully browsable **without** Firebase configured — it falls
back to a local mock product catalog and local (localStorage) cart/wishlist/order
state. Auth, real orders, and the admin dashboard require Firebase (see below).

## What's implemented

- **Storefront**: home, all products, category pages (`/category/[slug]`),
  product detail with color/size variant selection and live stock, search
  (empty/results/no-results states), wishlist, cart drawer.
- **Checkout**: shipping form, COD payment, coupon code (`FIRSTDROP500` is a
  working demo code), server-recalculated totals, order creation with
  variant-level stock decrement, order confirmation page.
- **Auth**: real Firebase Authentication — sign up (writes a `users/{uid}`
  profile doc with `role: "customer"`), sign in, sign out, password reset.
  Nothing here is mocked; it simply requires your Firebase credentials to
  actually authenticate.
- **Account**: order history (pulled from local order state for now — see
  "Known gaps" below).
- **Firestore security rules** (`firestore.rules`): role-based, admin-only
  writes to products/categories/coupons, orders never client-writable.

## Known gaps (not yet built)

1. **Admin dashboard** (`/admin`): still doesn't exist. Product CRUD, image
   upload, inventory, order management, customer list, coupon management,
   analytics — none of it has a UI. The service-layer pieces an admin panel
   would call (`requireAdmin`, Storage rules, Firestore write rules) are
   ready; nothing calls them yet.
2. **Guest-only checkout.** Orders are created with `customerId: "guest"` —
   there's no requirement to be signed in at checkout. This means: (a) a
   signed-in customer's own orders aren't linked to their account in
   Firestore, and (b) `firestore.rules`' customer-can-read-their-own-orders
   clause is currently unreachable. Order history on `/account` reads from a
   local client cache (populated by what `placeOrder` just returned), not
   from Firestore — it doesn't survive a device change. Fixing this means
   requiring sign-in before checkout and passing the real uid into the order.
2. **Category data is a hybrid.** `src/lib/categories.ts` reads Firestore
   first; the four route slugs (`t-shirts`, `trousers`, `sports`, `sale`)
   fall back to hardcoded title/description text if no matching Firestore
   doc exists yet, so the pages aren't blank before you've seeded
   `categories`. No product/customer data is ever fabricated — just nav copy.
3. **Search and multi-filter listing don't use Firestore queries directly.**
   `getFilteredProducts`/`searchProducts` fetch the (small) active catalog
   with one indexed equality filter (category, if given) and do the rest —
   price range, size/color membership, sale, stock, sort, and all of search —
   in memory. This is deliberate (see the comment in `products.ts`) and fine
   at small-to-medium catalog sizes; a large catalog would want a real search
   service (Algolia/Typesense), not more Firestore composite indexes.
4. **Responsive QA pass** at the specific breakpoints in the brief — audited
   for overflow-prone Tailwind patterns, not visually verified in a browser
   (no browser/screenshot tool in this environment).
5. Login/signup forms don't redirect back to the page the user came from; no
   route-level (middleware) protection on `/account` beyond the in-page
   `onAuthStateChanged` check.
6. **Everything below "Firebase setup"** requires your actual Firebase
   project — nothing in this repo has been run against live Firestore/Auth/
   Storage; every "safeQuery" style function has only been verified to
   degrade gracefully to an empty result when unconfigured (confirmed via
   local build), not to actually return real data.

## Firebase setup (required for auth/orders/admin)

1. Create a Firebase project → enable **Authentication** (Email/Password
   provider) → enable **Firestore** → enable **Storage**.
2. Firebase console → Project Settings → your web app → copy the config into
   `.env.local` (the `NEXT_PUBLIC_FIREBASE_*` keys).
3. Deploy `firestore.rules`: `firebase deploy --only firestore:rules` (requires
   the Firebase CLI and `firebase init` to link this rules file to your project).
4. Admin accounts are **not** created through the public sign-up form (by
   design — see the brief's security requirements). Create the first admin by
   signing up normally, then manually editing that user's `users/{uid}.role`
   field to `"admin"` in the Firestore console.
5. `FIREBASE_ADMIN_*` env vars are for a future server action / admin API
   route using `firebase-admin` (already an installed dependency) — generate
   a service account key from Project Settings → Service Accounts, and never
   commit it or prefix it with `NEXT_PUBLIC_`.

## Deployment

Designed for Vercel: `vercel deploy`, with the same env vars set in the
Vercel project settings. No Vercel-specific code beyond `next.config.mjs`'s
image remote patterns.

## Design tokens

See `tailwind.config.ts` — the `accent` lime-green (`#d2f000`), near-black
surfaces, Space Grotesk (display/headings) and Hanken Grotesk (body) are the
approved brand identity, carried over exactly from the original mockups.
Don't "improve" these toward a generic palette; that was an explicit
non-goal for this project.
