import { beforeEach, describe, expect, it, vi } from "vitest";

// Only the network edge is faked. Firestore is the real emulator.
const stripe = vi.hoisted(() => ({
  isStripeConfigured: () => true,
  createStripeSession: vi.fn(async (o: { id: string }) => ({ id: `cs_${o.id}`, url: "https://stripe.test/pay" })),
  closeStripeSession: vi.fn(async (): Promise<unknown> => null),
  lookupStripePayment: vi.fn(async (): Promise<unknown> => null),
  refundStripe: vi.fn(async () => {}),
}));
const paypal = vi.hoisted(() => ({
  isPayPalConfigured: () => true,
  createPayPalOrder: vi.fn(async (o: { id: string }) => ({ id: `PP_${o.id}`, url: "https://paypal.test/pay" })),
  capturePayPal: vi.fn(async (): Promise<unknown> => null),
  lookupPayPalPayment: vi.fn(async (): Promise<unknown> => null),
  refundPayPal: vi.fn(async () => {}),
}));
vi.mock("@/lib/payments/stripe", () => stripe);
vi.mock("@/lib/payments/paypal", () => paypal);

import { getAdminDb } from "@/lib/firebase/admin";
import {
  completePayment,
  finishPayPal,
  refundOrder,
  releaseLapsedOrders,
  settleOrder,
  startCheckout,
} from "@/lib/orders/service";
import {
  OrderError,
  advanceOrder,
  closeRefund,
  countOpenCodOrders,
  createOrder,
  getOrder,
  markCashCollected,
  markPaid,
  recordRefund,
} from "@/lib/orders/store";
import { addProduct, hold, lapse, order, product, wipe } from "./helpers";

const paid = (amountPence = 3400, ref = "pi_1") => ({ ref, amountPence, currency: "gbp" });

beforeEach(async () => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  await wipe();
  await addProduct("a");
  await addProduct("b");
});

describe("a piece can't be sold twice", () => {
  it("lets exactly one of ten simultaneous checkouts win", async () => {
    const results = await Promise.allSettled(Array.from({ length: 10 }, () => createOrder(order(["a"]))));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results)
      if (r.status === "rejected") expect((r.reason as OrderError).code).toBe("unavailable");
    expect((await product("a")).stockStatus).toBe("reserved");
    expect((await getAdminDb().collection("orders").get()).size).toBe(1);
  });

  it("never half-reserves a mixed bag", async () => {
    await createOrder(order(["a"]));
    await expect(createOrder(order(["b", "a"]))).rejects.toMatchObject({ code: "unavailable", productIds: ["a"] });
    expect((await product("b")).stockStatus).toBe("available");
  });

  it("gives overlapping bags to one buyer only", async () => {
    const r = await Promise.allSettled([createOrder(order(["a", "b"])), createOrder(order(["b", "a"]))]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });

  it("refuses drafts, sold and missing pieces", async () => {
    await addProduct("draft", { publication: "draft" });
    await addProduct("sold", { stockStatus: "sold" });
    for (const id of ["draft", "sold", "nope"])
      await expect(createOrder(order([id]))).rejects.toMatchObject({ code: "unavailable" });
  });
});

describe("pricing is decided by the server", () => {
  it("refuses a tampered or out-of-date total", async () => {
    await expect(createOrder(order(["a"], { expectedTotalPence: 1 }))).rejects.toMatchObject({ code: "price_changed" });
    expect((await product("a")).stockStatus).toBe("available");
  });

  it("applies a coupon once and gives it back if the order lapses", async () => {
    const ref = getAdminDb().collection("coupons").doc("TEN");
    await ref.set({ code: "TEN", type: "percentage", value: 10, minOrderPence: 0, expiresAt: null, usageLimit: 1, timesUsed: 0, active: true });
    const o = await createOrder(order(["a"], { couponCode: "TEN", expectedTotalPence: 3100 }));
    expect(o.discountPence).toBe(300);
    await expect(createOrder(order(["b"], { couponCode: "TEN", expectedTotalPence: 3100 }))).rejects.toThrow(/promo code/);
    await settleOrder(o.id, "cancelled", "");
    expect((await ref.get()).data()!.timesUsed).toBe(0);
  });

  it("enforces cash on delivery settings", async () => {
    await getAdminDb().collection("settings").doc("store").update({ codMaxPence: 1000 });
    await expect(createOrder(order(["a"], { paymentMethod: "cod" }))).rejects.toThrow(/limit/);
    await getAdminDb().collection("settings").doc("store").update({ codEnabled: false });
    await expect(createOrder(order(["a"], { paymentMethod: "cod" }))).rejects.toThrow(/isn't available/);
  });
});

describe("card payments", () => {
  it("reserves, then sells on confirmed payment, and ignores repeats", async () => {
    const { order: o, redirectUrl } = await startCheckout(order(["a"]));
    expect(redirectUrl).toBe("https://stripe.test/pay");
    expect((await getOrder(o.id))!.status).toBe("pending_payment");

    expect(await completePayment(o.id, paid())).toBe("confirmed");
    expect(await completePayment(o.id, paid())).toBe("already_paid");
    expect(await getOrder(o.id)).toMatchObject({ status: "confirmed", paymentStatus: "paid", paidPence: 3400 });
    expect((await product("a")).stockStatus).toBe("sold");
  });

  it("survives the same webhook arriving five times at once", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    const r = await Promise.all(Array.from({ length: 5 }, () => markPaid(o.id, paid())));
    expect(r.filter((x) => x.outcome === "confirmed")).toHaveLength(1);
  });

  it("puts the piece back if the payment page can't open", async () => {
    stripe.createStripeSession.mockRejectedValueOnce(new Error("down"));
    await expect(startCheckout(order(["a"]))).rejects.toThrow(/Nothing was charged/);
    expect((await product("a")).stockStatus).toBe("available");
    expect(await hold("a")).toBeUndefined();
  });

  it("refunds and cancels when the amount is wrong", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    expect(await completePayment(o.id, paid(100))).toBe("refund_needed");
    expect(stripe.refundStripe).toHaveBeenCalledWith("pi_1", 100, expect.any(String));
    expect(await getOrder(o.id)).toMatchObject({ status: "cancelled", paymentStatus: "refunded" });
    expect((await product("a")).stockStatus).toBe("available");
  });

  it("keeps the refund flagged if the provider refuses it", async () => {
    stripe.refundStripe.mockRejectedValueOnce(new Error("down"));
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid(100));
    expect((await getOrder(o.id))!.paymentStatus).toBe("refund_pending");
  });
});

describe("holds that lapse", () => {
  it("lets the next buyer reclaim the piece", async () => {
    const { order: first } = await startCheckout(order(["a"]));
    await lapse(first.id);
    const { order: second } = await startCheckout(order(["a"]));
    expect(stripe.closeStripeSession).toHaveBeenCalledWith(`cs_${first.id}`);
    expect((await getOrder(first.id))!.status).toBe("expired");
    expect((await hold("a"))!.orderId).toBe(second.id);
  });

  it("completes the first order instead if it turns out to be paid", async () => {
    const { order: first } = await startCheckout(order(["a"]));
    await lapse(first.id);
    stripe.closeStripeSession.mockResolvedValueOnce(paid());
    await expect(startCheckout(order(["a"]))).rejects.toMatchObject({ code: "unavailable" });
    expect((await getOrder(first.id))!.status).toBe("confirmed");
  });

  it("keeps the hold when the provider can't be reached", async () => {
    const { order: first } = await startCheckout(order(["a"]));
    await lapse(first.id);
    stripe.closeStripeSession.mockRejectedValueOnce(new Error("timeout"));
    await expect(startCheckout(order(["a"]))).rejects.toMatchObject({ code: "unavailable" });
    expect((await getOrder(first.id))!.status).toBe("pending_payment");
  });

  it("refunds a payment that lands after the piece went to someone else", async () => {
    const { order: first } = await startCheckout(order(["a"]));
    await lapse(first.id);
    const { order: second } = await startCheckout(order(["a"]));
    expect(await completePayment(first.id, paid(3400, "pi_late"))).toBe("refund_needed");
    expect(stripe.refundStripe).toHaveBeenCalledWith("pi_late", 3400, expect.any(String));
    expect((await hold("a"))!.orderId).toBe(second.id);
    expect(await completePayment(second.id, paid(3400, "pi_2"))).toBe("confirmed");
  });

  it("honours a late payment when the piece is still free", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await lapse(o.id);
    expect(await releaseLapsedOrders()).toBe(1);
    expect((await product("a")).stockStatus).toBe("available");
    expect(await completePayment(o.id, paid())).toBe("confirmed");
    expect((await product("a")).stockStatus).toBe("sold");
  });

  it("sweeps only lapsed orders", async () => {
    await startCheckout(order(["a"]));
    expect(await releaseLapsedOrders()).toBe(0);
  });
});

describe("PayPal", () => {
  const pp = (ids: string[]) => startCheckout(order(ids, { paymentMethod: "paypal" }));

  it("captures and confirms", async () => {
    const { order: o } = await pp(["a"]);
    paypal.capturePayPal.mockResolvedValueOnce({ ref: "CAP1", amountPence: 3400, currency: "GBP" });
    expect(await finishPayPal(o.id)).toBe("paid");
    expect(await finishPayPal(o.id)).toBe("paid");
    expect(paypal.capturePayPal).toHaveBeenCalledTimes(1);
    expect((await product("a")).stockStatus).toBe("sold");
  });

  it("releases the piece when declined", async () => {
    const { order: o } = await pp(["a"]);
    expect(await finishPayPal(o.id)).toBe("declined");
    expect((await product("a")).stockStatus).toBe("available");
  });

  it("won't take money once the hold has gone to someone else", async () => {
    const { order: first } = await pp(["a"]);
    await lapse(first.id);
    await pp(["a"]);
    await expect(finishPayPal(first.id)).rejects.toBeInstanceOf(OrderError);
    expect(paypal.capturePayPal).not.toHaveBeenCalled();
  });

  it("recovers a capture whose response was lost", async () => {
    const { order: o } = await pp(["a"]);
    paypal.capturePayPal.mockRejectedValueOnce(new Error("socket closed"));
    await expect(finishPayPal(o.id)).rejects.toThrow("socket closed");
    expect(await settleOrder(o.id, "cancelled", "")).toBe("unchanged");
    await lapse(o.id);
    paypal.lookupPayPalPayment.mockResolvedValue({ ref: "CAP1", amountPence: 3400, currency: "GBP" });
    await releaseLapsedOrders();
    expect((await getOrder(o.id))!.status).toBe("confirmed");
    paypal.lookupPayPalPayment.mockResolvedValue(null);
  });
});

describe("cash on delivery and fulfilment", () => {
  const ship = { courier: "Royal Mail", trackingNumber: "AB1", trackingUrl: "" };
  const cod = async () => (await startCheckout(order(["a"], { paymentMethod: "cod" }))).order;

  it("stays unpaid until the cash is recorded", async () => {
    const o = await cod();
    expect(await getOrder(o.id)).toMatchObject({ status: "confirmed", paymentStatus: "unpaid", paidPence: 0 });
    await expect(markCashCollected(o.id)).rejects.toThrow(/on its way/);
    await advanceOrder(o.id, "dispatched", ship);
    await advanceOrder(o.id, "delivered");
    expect((await getOrder(o.id))!.paymentStatus).toBe("unpaid");
    await markCashCollected(o.id);
    expect(await getOrder(o.id)).toMatchObject({ paymentStatus: "paid", paidPence: 3400 });
    await expect(markCashCollected(o.id)).rejects.toThrow();
  });

  it("walks the stock through its lifecycle", async () => {
    const o = await cod();
    const stock = async () => (await product("a")).stockStatus;
    expect(await stock()).toBe("sold");
    await advanceOrder(o.id, "packing");
    expect(await stock()).toBe("sold");
    await advanceOrder(o.id, "dispatched", ship);
    expect(await stock()).toBe("dispatched");
    await advanceOrder(o.id, "delivered");
    expect(await stock()).toBe("delivered");
    await advanceOrder(o.id, "returned");
    expect(await product("a")).toMatchObject({ stockStatus: "available", publication: "draft" });
  });

  it("blocks impossible moves", async () => {
    const o = await cod();
    await expect(advanceOrder(o.id, "delivered")).rejects.toThrow(/can't become/);
    await advanceOrder(o.id, "cancelled");
    expect((await product("a")).stockStatus).toBe("available");
    await expect(advanceOrder(o.id, "dispatched", ship)).rejects.toThrow(/can't become/);
    const p = (await startCheckout(order(["b"]))).order;
    await expect(advanceOrder(p.id, "dispatched", ship)).rejects.toThrow(/can't become/);
  });

  it("can't touch a piece that now belongs to another order", async () => {
    const o = await cod();
    await advanceOrder(o.id, "dispatched", ship);
    await advanceOrder(o.id, "returned");
    await getAdminDb().collection("products").doc("a").update({ publication: "published" });
    const next = await cod();
    await expect(advanceOrder(o.id, "cancelled")).rejects.toThrow();
    expect((await hold("a"))!.orderId).toBe(next.id);
  });
});

describe("refunds", () => {
  it("handles partial then full, never over the amount paid", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid());
    await refundOrder(o.id, 1000);
    expect(await getOrder(o.id)).toMatchObject({ paymentStatus: "partially_refunded", refundedPence: 1000 });
    await expect(refundOrder(o.id, 2401)).rejects.toThrow(/no larger/);
    await refundOrder(o.id, 2400);
    expect((await getOrder(o.id))!.paymentStatus).toBe("refunded");
    await expect(refundOrder(o.id, 1)).rejects.toThrow(/nothing left/);
  });

  it("doesn't double count the provider's webhook", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid());
    await refundOrder(o.id, 1000);
    await recordRefund(o.id, 1000, "webhook");
    expect((await getOrder(o.id))!.refundedPence).toBe(1000);
  });

  it("flags a refund when a paid order is cancelled", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid());
    await advanceOrder(o.id, "cancelled");
    expect((await getOrder(o.id))!.paymentStatus).toBe("refund_pending");
  });

  it("keeps the rest due after part of it is sent, until someone closes it", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid());
    await advanceOrder(o.id, "cancelled");
    await expect(closeRefund(o.id)).rejects.toThrow(/part of the refund/);
    await refundOrder(o.id, 1000);
    expect((await getOrder(o.id))!.paymentStatus).toBe("refund_pending");
    await closeRefund(o.id);
    expect((await getOrder(o.id))!.paymentStatus).toBe("partially_refunded");
  });

  it("cancels an unsent order that is refunded in full", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid());
    await refundOrder(o.id, 3400);
    expect((await getOrder(o.id))!.status).toBe("cancelled");
    expect((await product("a")).stockStatus).toBe("available");
    expect(await hold("a")).toBeUndefined();
  });

  it("leaves a sent order as sent when it is refunded in full", async () => {
    const { order: o } = await startCheckout(order(["a"]));
    await completePayment(o.id, paid());
    await advanceOrder(o.id, "dispatched", { courier: "RM", trackingNumber: "", trackingUrl: "" });
    await refundOrder(o.id, 3400);
    expect(await getOrder(o.id)).toMatchObject({ status: "dispatched", paymentStatus: "refunded" });
  });
});

describe("limits on unpaid orders", () => {
  it("caps a cash order at two pieces", async () => {
    await addProduct("c");
    await expect(createOrder(order(["a", "b", "c"], { paymentMethod: "cod" }))).rejects.toThrow(/up to 2 pieces/);
  });

  it("spots an open cash order by email or phone", async () => {
    const o = await createOrder(order(["a"], { paymentMethod: "cod" }));
    expect(await countOpenCodOrders({ email: "buyer@example.com", phone: "+447000000000" })).toBe(1);
    expect(await countOpenCodOrders({ email: "x@example.com", phone: "+447700900123" })).toBe(1);
    expect(await countOpenCodOrders({ email: "x@example.com", phone: "+447000000000" })).toBe(0);
    await advanceOrder(o.id, "cancelled");
    expect(await countOpenCodOrders({ email: "buyer@example.com", phone: "+447700900123" })).toBe(0);
  });

  it("closes a payment page it couldn't save", async () => {
    const db = getAdminDb();
    stripe.createStripeSession.mockImplementationOnce(async (o) => {
      // The order vanishes before its session can be written to it.
      await db.collection("orders").doc(o.id).delete();
      return { id: "cs_lost", url: "https://stripe.test/pay" };
    });
    await expect(startCheckout(order(["a"]))).rejects.toThrow();
    expect(stripe.closeStripeSession).toHaveBeenCalledWith("cs_lost");
  });
});
