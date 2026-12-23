"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { useBagCheck } from "@/components/BagDrawer";
import { Badge } from "@/components/Badge";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { placeOrder, previewCoupon } from "@/lib/actions/checkout";
import { track } from "@/lib/analytics";
import { bagTotal, useCartStore } from "@/lib/cart-store";
import { subscribeToAuth } from "@/lib/firebase/auth";
import { formatGBP } from "@/lib/format";
import type { PaymentOption } from "@/lib/payments/options";
import { shippingCost } from "@/lib/pricing";
import { useHydrated } from "@/lib/use-hydrated";
import type { PaymentMethod, ShippingMethod } from "@/types";

const PAYMENT_COPY: Record<PaymentMethod, { title: string; detail: string; button: string }> = {
  stripe: { title: "Card", detail: "Pay on Stripe’s secure page.", button: "Continue to card payment" },
  paypal: { title: "PayPal", detail: "Approve the payment on PayPal.", button: "Continue to PayPal" },
  cod: { title: "Cash on delivery", detail: "Pay the courier when it arrives.", button: "Place order and pay on delivery" },
};

const RETURNED: Record<string, string> = {
  cancelled: "You left before paying, so nothing was charged. Your bag is still here.",
  failed: "The payment didn’t go through and nothing was charged. Try again or pay another way.",
  expired: "Your hold ran out before the payment finished. Nothing was charged. Check your bag and try again.",
};

const EMPTY = { name: "", email: "", phone: "", line1: "", line2: "", city: "", county: "", postcode: "" };
type Form = typeof EMPTY;

export function CheckoutClient({
  methods,
  freeShippingOverPence,
  payments,
  returned,
}: {
  methods: ShippingMethod[];
  freeShippingOverPence: number | null;
  payments: PaymentOption[];
  returned?: string;
}) {
  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  const removeLines = useCartStore((s) => s.removeLines);
  const [recheck, setRecheck] = useState(true);
  const gone = useBagCheck(hydrated && recheck);

  const [user, setUser] = useState<User | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [payment, setPayment] = useState<PaymentMethod | "">(payments[0]?.method ?? "");
  const [codeInput, setCodeInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discountPence: number; forSubtotal: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; fields?: Record<string, string> } | null>(null);
  const errorBox = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(
    () =>
      subscribeToAuth((u) => {
        setUser(u);
        if (u) setForm((f) => ({ ...f, name: f.name || (u.displayName ?? ""), email: f.email || (u.email ?? "") }));
      }),
    []
  );

  const started = useRef(false);
  useEffect(() => {
    if (!hydrated || started.current || !lines.length) return;
    started.current = true;
    track("begin_checkout", lines);
  }, [hydrated, lines]);

  if (!hydrated) return <p role="status" className="mt-8">Loading your bag…</p>;
  if (!lines.length)
    return (
      <div className="mt-8">
        <EmptyState title="Your bag is empty" action={<ButtonLink href="/products">Shop all</ButtonLink>} />
      </div>
    );
  if (!methods.length || !payments.length)
    return (
      <div className="mt-8">
        <EmptyState title="Checkout isn’t open yet" action={<ButtonLink href="/contact" variant="secondary">Contact us</ButtonLink>}>
          We’re still setting up delivery and payment. Your bag will be here when you come back.
        </EmptyState>
      </div>
    );

  const subtotal = bagTotal(lines);
  // A discount was worked out for one subtotal; it doesn't carry to another.
  const discount = coupon?.forSubtotal === subtotal ? coupon.discountPence : 0;
  const method = methods.find((m) => m.id === methodId) ?? methods[0];
  const shipping = shippingCost(method, subtotal - discount, { freeShippingOverPence });
  const total = subtotal - discount + shipping;
  const usable = payments.filter(
    (p) => (p.maxPence == null || total <= p.maxPence) && (p.maxItems == null || lines.length <= p.maxItems)
  );
  const chosen = usable.find((p) => p.method === payment) ?? usable[0];

  const field = (name: keyof Form) => ({
    name,
    value: form[name],
    error: error?.fields?.[name] ?? null,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  function fail(message: string, fields?: Record<string, string>) {
    setError({ message, fields });
    setBusy(false);
    requestAnimationFrame(() => {
      // The first one on the page, which is not the order they were checked in.
      const inputs = Array.from(formRef.current?.querySelectorAll("input") ?? []);
      (inputs.find((i) => i.name && fields?.[i.name]) ?? errorBox.current)?.focus();
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !chosen) return;
    setBusy(true);
    setError(null);
    try {
      const result = await placeOrder(
        {
          productIds: lines.map((l) => l.productId),
          customer: { name: form.name, email: form.email, phone: form.phone },
          shippingAddress: { line1: form.line1, line2: form.line2, city: form.city, county: form.county, postcode: form.postcode, country: "GB" },
          shippingMethodId: method.id,
          paymentMethod: chosen.method,
          couponCode: discount ? coupon!.code : undefined,
          expectedTotalPence: total,
        },
        user ? await user.getIdToken() : null
      );
      if (result.ok) {
        // Full navigation: the destination may be Stripe or PayPal.
        window.location.assign(result.redirectUrl);
        return;
      }
      if (result.code) {
        // Something about the bag changed. Load the live prices and stock again.
        setRecheck(false);
        setTimeout(() => setRecheck(true));
      }
      fail(result.error, result.fields);
    } catch {
      fail("We couldn’t reach the shop. Check your connection and try again.");
    }
  }

  async function applyCode() {
    setCouponError(null);
    const r = await previewCoupon(codeInput, subtotal).catch(() => ({ ok: false as const, error: "We couldn’t check that code. Try again." }));
    if (r.ok) setCoupon({ code: r.code, discountPence: r.discountPence, forSubtotal: subtotal });
    else {
      setCoupon(null);
      setCouponError(r.error);
    }
  }

  const wrong = Object.keys(error?.fields ?? {}).filter((k) => k in EMPTY).length;

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
      <div className="flex flex-col gap-10">
        {returned && RETURNED[returned] && !error && <Notice>{RETURNED[returned]}</Notice>}
        <div ref={errorBox} tabIndex={-1} className="empty:hidden">
          {error && !wrong && <Notice tone="error">{error.message}</Notice>}
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-4 font-display text-xl font-semibold">Contact</legend>
          {!user && (
            <p className="-mt-2 text-sm text-on-surface-variant sm:col-span-2">
              No account needed.{" "}
              <Link href="/login?next=/checkout" className="text-link">
                Sign in
              </Link>{" "}
              if you’d like this order saved to yours.
            </p>
          )}
          <Field label="Email" type="email" autoComplete="email" inputMode="email" className="sm:col-span-2" hint="For your confirmation and tracking." {...field("email")} />
          <Field label="Full name" autoComplete="name" {...field("name")} />
          <Field label="Phone" type="tel" autoComplete="tel" hint="In case the courier needs you." {...field("phone")} />
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-4 font-display text-xl font-semibold">Delivery address</legend>
          <Field label="Address line 1" autoComplete="address-line1" className="sm:col-span-2" {...field("line1")} />
          <Field label="Address line 2 (optional)" autoComplete="address-line2" className="sm:col-span-2" {...field("line2")} />
          <Field label="Town or city" autoComplete="address-level2" {...field("city")} />
          <Field label="County (optional)" autoComplete="address-level1" {...field("county")} />
          <Field label="Postcode" autoComplete="postal-code" autoCapitalize="characters" {...field("postcode")} />
          <div>
            <p className="mb-1.5 text-sm font-semibold">Country</p>
            <p className="py-3">United Kingdom</p>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-display text-xl font-semibold">Delivery</legend>
          <div className="divide-y divide-outline-variant border-y border-outline-variant">
            {methods.map((m) => {
              const cost = shippingCost(m, subtotal - discount, { freeShippingOverPence });
              return (
                <Option key={m.id} name="shipping" checked={m.id === method.id} onChange={() => setMethodId(m.id)} title={m.name} detail={m.estimate} aside={cost ? formatGBP(cost) : "Free"} />
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-display text-xl font-semibold">Payment</legend>
          <div className="divide-y divide-outline-variant border-y border-outline-variant">
            {usable.map((p) => (
              <Option
                key={p.method}
                name="payment"
                checked={p.method === chosen?.method}
                onChange={() => setPayment(p.method)}
                title={PAYMENT_COPY[p.method].title}
                detail={PAYMENT_COPY[p.method].detail}
                aside={p.testMode ? <Badge tone="accent">Test mode</Badge> : null}
              />
            ))}
          </div>
          {!usable.length && <Notice className="mt-4">This order is too big for cash on delivery. Take something out, or contact us.</Notice>}
          {chosen?.testMode && (
            <p className="mt-3 text-sm text-on-surface-variant">Test mode is on. No real money will be taken.</p>
          )}
        </fieldset>
      </div>

      <aside className="h-fit border-t border-on-surface pt-5 lg:sticky lg:top-24">
        <h2 className="mb-2 font-display text-xl font-semibold">Your order</h2>
        <ul className="divide-y divide-outline-variant">
          {lines.map((l) => (
            <li key={l.productId} className="flex gap-3 py-3">
              <div className="relative h-20 w-16 flex-shrink-0 bg-surface-container">
                {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{l.title}</p>
                <p className="text-sm text-on-surface-variant">
                  Size {l.sizeLabel}, {l.condition}
                </p>
                {gone.includes(l.productId) && (
                  <p className="text-sm font-semibold text-error">
                    No longer available{" "}
                    <button type="button" className="ml-2 min-h-8 underline underline-offset-4" onClick={() => removeLines([l.productId])}>
                      Remove
                    </button>
                  </p>
                )}
              </div>
              <span className="font-semibold">{formatGBP(l.pricePence)}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-outline-variant py-4">
          <div className="flex items-end gap-2">
            <Field
              label="Promo code"
              autoComplete="off"
              autoCapitalize="characters"
              className="flex-1"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                applyCode();
              }}
            />
            <Button variant="secondary" className="!min-h-[50px]" onClick={applyCode} disabled={!codeInput.trim()}>
              Apply
            </Button>
          </div>
          {couponError && (
            <p role="alert" className="mt-2 text-sm text-error">
              {couponError}
            </p>
          )}
          {discount > 0 && (
            <p role="status" className="mt-2 text-sm text-accent">
              {coupon!.code} applied.
            </p>
          )}
        </div>

        <dl className="border-t border-outline-variant pt-4">
          <Row label="Subtotal" value={formatGBP(subtotal)} />
          {discount > 0 && <Row label="Discount" value={`−${formatGBP(discount)}`} />}
          <Row label="Delivery" value={shipping ? formatGBP(shipping) : "Free"} />
          <div className="mt-2 flex items-baseline justify-between border-t border-on-surface pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="font-display text-2xl font-semibold">{formatGBP(total)}</dd>
          </div>
        </dl>

        <Button type="submit" size="lg" fullWidth className="mt-5" disabled={busy || gone.length > 0 || !chosen}>
          {busy ? "One moment…" : chosen ? `${PAYMENT_COPY[chosen.method].button}, ${formatGBP(total)}` : "No way to pay"}
        </Button>
        {wrong > 0 && (
          <p role="alert" className="mt-3 text-sm text-error">
            {wrong === 1 ? "One detail needs" : `${wrong} details need`} fixing above.
          </p>
        )}
        <p className="mt-3 text-sm text-on-surface-variant">
          By ordering you agree to our{" "}
          <Link href="/terms" className="text-link">
            terms
          </Link>
          . You can cancel within 14 days of delivery. See{" "}
          <Link href="/returns" className="text-link">
            returns
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-link">
            privacy
          </Link>
          .
        </p>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Option({
  name,
  checked,
  onChange,
  title,
  detail,
  aside,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  detail: string;
  aside: React.ReactNode;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-4 py-3">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-5 w-5 flex-shrink-0 accent-accent" />
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-sm text-on-surface-variant">{detail}</span>}
      </span>
      <span className="font-semibold">{aside}</span>
    </label>
  );
}
