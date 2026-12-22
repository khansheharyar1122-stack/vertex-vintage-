# Vertex Vintage

Online shop for one-off vintage streetwear. UK delivery, prices in GBP.

Next.js 15 (App Router), React 19, TypeScript, Tailwind, Firebase (Auth, Firestore, Storage), Stripe and PayPal.

- [Setup and launch checklist](docs/DEPLOYMENT.md)
- [What changed from Trendora, and why](docs/AUDIT.md)

## Run it

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

Without Firebase details the shop opens but is empty. It never shows made-up products.

| Command | What it does |
| --- | --- |
| `npm run build` | Production build, including type and lint checks |
| `npm test` | Unit tests: money, validation, stock, filters |
| `npm run test:integration` | Orders, payments, refunds and security rules against the Firebase emulators. Needs Java and `firebase-tools` |
| `npm run admin -- you@example.com` | Makes an existing account an admin. Add `--remove` to undo |

## How it fits together

- **Reading** products goes through the Firebase client SDK, so the security rules always apply.
- **Writing** products, orders, stock and settings happens only on the server, in `src/lib/actions`. Admin actions check the caller's ID token and role every time. The rules refuse those writes from a browser.
- **One of one.** Checkout takes a lock, `holds/{productId}`, in a Firestore transaction. Only one order can own a piece. Unpaid holds last 40 minutes.
- **Payment** counts only when Stripe or PayPal confirms it to the server and the amount matches. If a payment can't be honoured, it is refunded automatically. Card details never touch this app.
- **Money** is whole pence everywhere.

| Path | What's there |
| --- | --- |
| `src/app/(store)` | Shop pages |
| `src/app/admin` | Admin pages |
| `src/app/api` | Payment webhooks, order links, daily clean-up |
| `src/lib/orders` | Order and stock logic |
| `src/lib/payments` | Stripe and PayPal |
| `firestore.rules`, `storage.rules` | Security rules |
