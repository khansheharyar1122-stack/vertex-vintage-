# Setup and launch

Do these in order. Use test payments until the test order at the end has worked.

## 1. Firebase

1. Create a project. Turn on **Authentication** (Email/Password), **Firestore** (a London or EU location) and **Storage** (this needs the Blaze plan).
2. Add a web app and copy its details into the `NEXT_PUBLIC_FIREBASE_*` variables.
3. Under Service accounts, generate a key and copy it into `FIREBASE_ADMIN_*`. Keep that file off GitHub.
4. Publish the rules and indexes from this folder:

   ```bash
   npx firebase-tools login
   ```

   ```bash
   npx firebase-tools deploy --only firestore,storage --project YOUR_PROJECT_ID
   ```

   If it asks to let Storage rules read Firestore, say yes. Photo uploads are refused without it.
5. Under Authentication > Settings > Authorised domains, add your domain.

## 2. Hosting (Vercel)

1. Import the repository. The defaults are right.
2. Add every variable you need from `.env.example`. Only public ones start with `NEXT_PUBLIC_`.
3. `vercel.json` runs a daily clean-up of unpaid orders. It needs `CRON_SECRET`. Stock doesn't depend on it, because checkout frees expired holds itself.

Keep test and live apart: use a second Firebase project and test payment keys for Vercel's Preview environment.

## 3. Your admin account

Sign up on the site, then run this from a computer with `.env.local` filled in:

```bash
npm run admin -- you@example.com
```

Open `/admin`. The list at the top shows what's left. Checkout stays closed until there is a delivery option and a way to pay.

## 4. Payments

**Stripe.** Set `STRIPE_SECRET_KEY`. Add a webhook to `https://YOUR_DOMAIN/api/webhooks/stripe` for `checkout.session.completed`, `checkout.session.expired` and `charge.refunded`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.

**PayPal.** Create a REST app and set the client ID and secret. Add a webhook to `https://YOUR_DOMAIN/api/webhooks/paypal` for `CHECKOUT.ORDER.APPROVED` and `PAYMENT.CAPTURE.COMPLETED`. Put its ID in `PAYPAL_WEBHOOK_ID`.

**Cash on delivery.** Off until you switch it on in Settings. First check that your courier collects cash.

To go live, swap in the live credentials and webhook secrets, set `PAYPAL_ENV=live` if you use PayPal, and set `PAYMENTS_LIVE_ENABLED=true`.

## 5. Launch checklist

- [ ] Rules and indexes deployed
- [ ] `NEXT_PUBLIC_SITE_URL` is the real https address
- [ ] Business name, address, email and delivery options are in Settings
- [ ] Real products with your own photos
- [ ] Test order by card: paid, confirmed, piece shows as sold
- [ ] Test order abandoned on the payment page: piece comes back
- [ ] Test refund from the admin
- [ ] The same three with PayPal, if you use it
- [ ] Order emails arrive and aren't marked as spam
- [ ] An account that isn't an admin is refused at `/admin`
- [ ] Legal pages checked (below)
- [ ] Live payments on, then one small real order, refunded
- [ ] Sitemap (`/sitemap.xml`) added to Google Search Console
- [ ] Product feed (`/feeds/google-merchant.xml`) added to Merchant Center, if you use it

## 6. Check with a solicitor or adviser

These pages are drafts based on UK consumer rules. They aren't legal advice.

- **Returns:** 14 days to cancel, 14 more to send back, and the customer pays return postage unless the item is faulty or misdescribed. Confirm that's your policy.
- **Condition grades:** the meanings of Excellent, Very Good and Good are in `src/lib/condition-guide.ts`. Make sure you agree with them.
- **Privacy:** check how long data is kept, the companies named, and whether you must register with the ICO.
- **Terms:** check liability, governing law and when the contract is formed.

## 7. Keeping it safe

- `firebase`, `firebase-admin` and `zod` need major upgrades to clear the remaining `npm audit` warnings. They are worth doing soon after launch, with the integration tests as the safety net.
- Next.js 15 is a maintenance release line. Plan the move to 16.
