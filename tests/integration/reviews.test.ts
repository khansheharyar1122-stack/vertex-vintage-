import { beforeEach, describe, expect, it } from "vitest";
import { getAdminDb } from "@/lib/firebase/admin";
import { hideDeadOffers } from "@/lib/offers";
import { DEFAULT_HOME, newSection } from "@/lib/home";
import { createOrder } from "@/lib/orders/store";
import { addReview, getPublishedReviews, getReview } from "@/lib/reviews";
import { addProduct, order, wipe } from "./helpers";

beforeEach(wipe);
const words = { name: "Sam", rating: 2, text: "Slow to arrive but as described." };

describe("reviews", () => {
  it("are one per order, wait to be read, and never expose the order number", async () => {
    await addProduct("a");
    const o = await createOrder(order(["a"]));
    expect(await addReview(o, words)).toBe(true);
    expect(await addReview(o, { ...words, rating: 5 })).toBe(false);
    expect((await getReview(o.id))?.rating).toBe(2);
    expect(await getPublishedReviews()).toEqual([]);

    await getAdminDb().collection("reviews").doc(o.id).update({ status: "shown" });
    const [shown] = await getPublishedReviews();
    expect(shown).toMatchObject({ name: "Sam", rating: 2, piece: "Piece a" });
    expect(JSON.stringify(shown)).not.toContain(o.orderNumber);
  });
});

describe("homepage offers", () => {
  it("come down when their code stops working", async () => {
    const coupon = (code: string, extra: object) =>
      getAdminDb().collection("coupons").doc(code).set({ code, type: "percentage", value: 10, minOrderPence: 0, expiresAt: null, usageLimit: null, timesUsed: 0, active: true, ...extra });
    await coupon("LIVE10", {});
    await coupon("OLD10", { expiresAt: "2020-01-01T00:00:00.000Z" });
    await coupon("USED10", { usageLimit: 1, timesUsed: 1 });
    const offer = (code: string) => newSection("offer", code || "none", { title: "Offer", code });
    const home = await hideDeadOffers({ ...DEFAULT_HOME, sections: ["LIVE10", "OLD10", "USED10", "NEVER10", ""].map(offer) });
    expect(home!.sections.map((s) => s.id)).toEqual(["LIVE10", "none"]);
  });
});
