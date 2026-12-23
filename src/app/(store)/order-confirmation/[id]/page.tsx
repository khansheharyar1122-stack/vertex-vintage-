import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { ReviewCard } from "@/components/ReviewCard";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { formatDate, formatGBP } from "@/lib/format";
import { METHOD_LABELS, ORDER_LABELS, PAYMENT_LABELS } from "@/lib/order-labels";
import { hasOrderAccess } from "@/lib/orders/cookies";
import { settleReview, syncStripe } from "@/lib/orders/service";
import { getOrder } from "@/lib/orders/store";
import { orderAssistanceLink } from "@/lib/whatsapp";
import type { OrderStatus } from "@/types";
import { canReview, getReview } from "@/lib/reviews";
import { OrderEffects } from "./OrderEffects";
import { ReviewForm } from "./ReviewForm";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STEPS: OrderStatus[] = ["confirmed", "packing", "dispatched", "delivered"];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const allowed = isFirebaseAdminConfigured && (await hasOrderAccess(id));
  let order = allowed ? await getOrder(id) : null;
  if (order?.status === "pending_payment") {
    // Ask the provider directly, in case its message to us is late.
    const check =
      order.paymentMethod === "stripe" ? syncStripe(id) : order.paymentStatus === "in_review" ? settleReview(id) : null;
    await check?.catch((err) => console.error("[orders] sync failed:", err));
    order = await getOrder(order.id);
  }

  if (!order)
    return (
      <div className="wrap py-16">
        <h1 className="headline mb-8 text-[2rem]">We can’t show that order</h1>
        <EmptyState title="Use the link in your email" action={<ButtonLink href="/account">Go to your account</ButtonLink>}>
          To keep orders private, they only open from the link in your confirmation email or from the account
          you ordered with.
        </EmptyState>
      </div>
    );

  const reviewable = canReview(order);
  // A failed look-up only hides the form; the order itself still shows.
  const review = reviewable
    ? await getReview(order.id).catch((err) => {
        console.error("[reviews] look-up failed:", err);
        return undefined;
      })
    : undefined;

  const pending = order.status === "pending_payment";
  const live = STEPS.includes(order.status);
  const cod = order.paymentMethod === "cod";
  const a = order.shippingAddress;
  const f = order.fulfilment;
  const whatsapp = orderAssistanceLink(order.orderNumber);

  const inReview = order.paymentStatus === "in_review";
  const heading = pending
    ? inReview
      ? "PayPal is reviewing your payment"
      : "Checking your payment"
    : { confirmed: "Thanks, it’s yours", packing: "We’re packing your order", dispatched: "It’s on its way", delivered: "Delivered", returned: "Returned", cancelled: "This order was cancelled", expired: "This order wasn’t completed" }[
        order.status as Exclude<OrderStatus, "pending_payment">
      ];
  const message = inReview
    ? "We’re holding your pieces until PayPal decides. This can take a day or more. Please don’t pay again. We’ll email you either way."
    : pending
    ? "This usually takes a few seconds. You can leave this page; we’ll email you when it’s confirmed."
    : order.status === "confirmed"
      ? cod
        ? `Have ${formatGBP(order.totalPence)} in cash ready for the courier.`
        : "Your payment went through. We’ll email you when it’s sent."
      : order.status === "expired" || (order.status === "cancelled" && !order.paidPence)
        ? "You haven’t been charged."
        : order.paymentStatus === "refund_pending"
          ? "Your refund is being processed."
          : null;

  return (
    <PageWrap className="pt-10 lg:pt-14">
      <OrderEffects
        pending={pending && !inReview}
        inReview={inReview}
        placed={live}
        orderNumber={order.orderNumber}
        totalPence={order.totalPence}
        items={order.items}
      />
      <h1 className="headline text-[2rem] sm:text-[2.75rem]">{heading}</h1>
      <p className="mt-4 text-lg text-on-surface-variant">
        Order {order.orderNumber}, {formatDate(order.createdAt)}
      </p>
      {message && <p className="mt-2 max-w-xl text-lg">{message}</p>}

      {live && (
        <ol className="mt-10 grid grid-cols-4 gap-1.5 sm:gap-3">
          {STEPS.map((s, i) => {
            const done = i <= STEPS.indexOf(order!.status);
            return (
              <li key={s} aria-current={s === order!.status ? "step" : undefined} className={done ? "border-t-4 border-accent pt-2 text-sm font-semibold" : "border-t-4 border-outline-variant pt-2 text-sm text-on-surface-variant"}>
                {ORDER_LABELS[s]}
              </li>
            );
          })}
        </ol>
      )}
      {f.dispatchedAt && (
        <p className="mt-6">
          Sent with {f.courier} on {formatDate(f.dispatchedAt)}.
          {f.trackingNumber && (
            <>
              {" "}
              Tracking:{" "}
              {f.trackingUrl ? (
                <a href={f.trackingUrl} target="_blank" rel="noopener noreferrer" className="text-link font-semibold">
                  {f.trackingNumber}
                </a>
              ) : (
                <span className="font-semibold">{f.trackingNumber}</span>
              )}
            </>
          )}
        </p>
      )}

      {reviewable && review !== undefined && (
        <section id="review" className="mt-12 grid scroll-mt-28 gap-8 bg-surface-container-lowest p-5 sm:p-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14 lg:p-12">
          <div>
            <h2 className="headline text-[1.75rem] lg:text-4xl">{review ? "Your review" : "How did we do?"}</h2>
            <p className="mt-4 max-w-sm text-on-surface-variant">
              {review
                ? review.status === "shown"
                  ? "It’s on the shop. Thank you."
                  : review.status === "hidden"
                    ? `We haven’t published it. Reason: ${review.hiddenBecause.toLowerCase()}.`
                    : "We’ll read it and put it up on the shop."
                : "Tell the next person what it’s like to buy from us. We publish good and bad."}
            </p>
          </div>
          {review ? <ReviewCard review={review} /> : <ReviewForm orderId={order.id} name={order.customer.name.split(" ")[0]} />}
        </section>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-outline-variant border-y border-outline-variant">
          {order.items.map((l) => (
            <li key={l.productId} className="flex gap-4 py-4">
              <div className="relative h-28 w-[88px] flex-shrink-0 bg-surface-container">
                {l.image && <Image src={l.image} alt="" fill sizes="88px" className="object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{l.title}</p>
                <p className="mt-1 text-sm text-on-surface-variant">
                  Size {l.sizeLabel}, {l.condition}. {l.sku}
                </p>
              </div>
              <span className="font-semibold">{formatGBP(l.pricePence)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-8">
          <dl className="border-t border-on-surface pt-4">
            {[
              ["Subtotal", formatGBP(order.subtotalPence)],
              ...(order.discountPence ? [["Discount", `−${formatGBP(order.discountPence)}`]] : []),
              [order.shippingMethod.name, order.shippingPence ? formatGBP(order.shippingPence) : "Free"],
              ["Total", formatGBP(order.totalPence)],
              ...(order.refundedPence ? [["Refunded", formatGBP(order.refundedPence)]] : []),
            ].map(([k, v]) => (
              <div key={k} className={`flex justify-between py-1 ${k === "Total" ? "font-bold" : ""}`}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            <div className="flex justify-between py-1 text-on-surface-variant">
              <dt>{METHOD_LABELS[order.paymentMethod]}</dt>
              <dd>{cod && order.paymentStatus === "unpaid" && live ? "Pay on delivery" : PAYMENT_LABELS[order.paymentStatus]}</dd>
            </div>
          </dl>
          <div>
            <h2 className="mb-1 font-semibold">Delivering to</h2>
            <address className="not-italic text-on-surface-variant">
              {[order.customer.name, a.line1, a.line2, a.city, a.county, a.postcode].filter(Boolean).map((x, i) => (
                <span key={i} className="block">
                  {x}
                </span>
              ))}
            </address>
          </div>
          <div className="flex flex-col gap-2">
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="text-link py-2">
                Ask about this order on WhatsApp
              </a>
            )}
            <ButtonLink href="/products" variant="secondary">
              Keep browsing
            </ButtonLink>
          </div>
        </div>
      </div>
    </PageWrap>
  );
}
