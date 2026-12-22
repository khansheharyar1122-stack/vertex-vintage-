"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/lib/cart-store";
import { validateCoupon } from "@/lib/coupons";
import { computeShipping, useOrderStore } from "@/lib/orders";
import { placeOrder } from "@/lib/actions/place-order";
import { checkoutAssistanceLink } from "@/lib/whatsapp";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";
import type { Address } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);
  const clearCart = useCartStore((s) => s.clear);
  const addOrder = useOrderStore((s) => s.addOrder);
  const subtotal = useCartStore((s) => s.subtotal());

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    addressLine: "",
    landmark: "",
    city: "Lahore",
    area: "",
  });
  const [couponCode, setCouponCode] = useState("");
  const [couponState, setCouponState] = useState<{ discount: number; message: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const shipping = useMemo(
    () => computeShipping(subtotal - (couponState?.discount ?? 0)),
    [subtotal, couponState]
  );
  const total = Math.max(0, subtotal - (couponState?.discount ?? 0) + shipping);
  const checkoutWaLink = checkoutAssistanceLink(lines.length, formatPKR(total));

  async function applyCoupon() {
    const result = await validateCoupon(couponCode, subtotal);
    setCouponState(result.valid ? { discount: result.discount, message: result.message } : null);
    if (!result.valid) setFormError(result.message);
    else setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!form.fullName || !form.phone || !form.addressLine || !form.city) {
      setFormError("Please fill in all required shipping fields.");
      return;
    }
    if (lines.length === 0) {
      setFormError("Your cart is empty.");
      return;
    }

    setSubmitting(true);

    const address: Address = {
      id: "checkout-address",
      label: "Delivery Address",
      fullName: form.fullName,
      phone: form.phone,
      addressLine: form.addressLine,
      landmark: form.landmark,
      city: form.city,
      area: form.area,
      isDefault: true,
    };

    const result = await placeOrder({
      items: lines.map((l) => ({ sku: l.sku, quantity: l.quantity })),
      couponCode: couponCode || undefined,
      shippingAddress: address,
      paymentMethod: "cod",
    });

    setSubmitting(false);

    if (!result.ok || !result.order) {
      setFormError(result.error ?? "Something went wrong placing your order.");
      return;
    }

    addOrder(result.order);
    clearCart();
    router.push(`/order-confirmation/${result.order.orderNumber}`);
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-content flex-col items-center gap-4 px-margin-mobile py-24 text-center">
        <Icon name="shopping_bag" size={36} className="text-on-surface-variant" />
        <p className="text-sm text-on-surface-variant">
          Your cart is empty &mdash; add something before checking out.
        </p>
        <Link href="/products">
          <Button variant="secondary">Browse Products</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
      <h1 className="font-display text-2xl font-bold uppercase text-on-surface sm:text-3xl">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-8">
          {/* Contact */}
          <section>
            <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
              Step 01 &middot; Contact Credentials
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
              />
              <input
                required
                placeholder="Mobile number (WhatsApp dispatch)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email (optional — for order updates)"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none sm:col-span-2"
              />
            </div>
          </section>

          {/* Shipping */}
          <section>
            <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
              Step 02 &middot; Shipping Destination
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="House / street address"
                value={form.addressLine}
                onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none sm:col-span-2"
              />
              <input
                placeholder="Nearby landmark (optional)"
                value={form.landmark}
                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
              />
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface focus:border-accent focus:outline-none"
              >
                {["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
              <input
                placeholder="Sector / area / mohalla"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="rounded-sm border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none sm:col-span-2"
              />
            </div>
          </section>

          {/* Payment */}
          <section>
            <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
              Step 03 &middot; Payment Protocol
            </h2>
            <div className="flex items-center justify-between rounded-sm border border-accent bg-accent/10 px-4 py-4">
              <div className="flex items-center gap-3">
                <Icon name="payments" className="text-accent" />
                <div>
                  <p className="text-sm font-semibold text-on-surface">Cash on Delivery (COD)</p>
                  <p className="text-xs text-on-surface-variant">
                    Pay with cash directly to the courier upon doorstep delivery.
                  </p>
                </div>
              </div>
              <span className="rounded-sm bg-accent px-2 py-1 text-[10px] font-bold uppercase text-on-accent">
                Popular in Pakistan
              </span>
            </div>
            <p className="mt-2 text-[11px] text-on-surface-variant">
              Card and digital wallet payments are coming soon.
            </p>
            {checkoutWaLink && (
              <a
                href={checkoutWaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-2 rounded-sm border border-outline-variant py-3 text-xs font-display font-semibold uppercase tracking-wide text-on-surface hover:border-accent hover:text-accent"
              >
                <Icon name="chat" size={16} /> Checkout Assistance via WhatsApp
              </a>
            )}
          </section>

          {formError && (
            <p className="rounded-sm border border-error-container bg-error-container/20 px-4 py-3 text-xs text-error">
              {formError}
            </p>
          )}
        </div>

        {/* Order summary */}
        <aside className="h-fit rounded-md border border-outline-variant bg-surface-container-lowest p-5">
          <h2 className="mb-4 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
            Order Summary &middot; {lines.length} items
          </h2>
          <ul className="flex flex-col gap-3 border-b border-outline-variant pb-4">
            {lines.map((line) => (
              <li key={line.sku} className="flex gap-3">
                <div className="relative h-14 w-12 flex-shrink-0 overflow-hidden rounded-sm bg-surface-container-high">
                  {line.image && (
                    <Image src={line.image} alt={line.name} fill className="object-cover" />
                  )}
                </div>
                <div className="flex flex-1 items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-on-surface">{line.name}</p>
                    <p className="text-[11px] text-on-surface-variant">
                      {line.color} / {line.size} &middot; Qty {line.quantity}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-xs font-semibold text-on-surface">
                    {formatPKR(line.unitPrice * line.quantity)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex gap-2 py-4">
            <input
              placeholder="Promo code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="flex-1 rounded-sm border border-outline-variant bg-surface-container px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={applyCoupon}
              className="rounded-sm border border-outline-variant px-3 text-xs font-semibold uppercase text-on-surface hover:border-accent hover:text-accent"
            >
              Apply
            </button>
          </div>
          {couponState && (
            <p className="mb-2 text-[11px] text-accent">{couponState.message}</p>
          )}

          <div className="flex flex-col gap-2 border-t border-outline-variant pt-4 text-sm">
            <div className="flex justify-between text-on-surface-variant">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            {couponState && couponState.discount > 0 && (
              <div className="flex justify-between text-accent">
                <span>Discount</span>
                <span>−{formatPKR(couponState.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-on-surface-variant">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : formatPKR(shipping)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-outline-variant pt-3 font-display text-base font-bold text-on-surface">
              <span>Total</span>
              <span className="text-accent">{formatPKR(total)}</span>
            </div>
          </div>

          <Button type="submit" fullWidth size="lg" className="mt-5" disabled={submitting}>
            {submitting ? "Placing Order..." : `Complete Order · ${formatPKR(total)}`}
          </Button>
          <p className="mt-3 text-center text-[11px] text-on-surface-variant">
            By placing this order you agree to our 7-Day Doorstep Exchange policy.
          </p>
        </aside>
      </form>
    </div>
  );
}
