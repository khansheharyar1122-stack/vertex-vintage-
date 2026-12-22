import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { getBytes, ref, uploadBytes, deleteObject, listAll } from "firebase/storage";
import { setLogLevel } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

// The point of these tests is refused writes; don't log each one.
setLogLevel("silent");

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
    storage: { rules: readFileSync("storage.rules", "utf8"), host: "127.0.0.1", port: 9199 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "products/live"), { publication: "published", pricePence: 1000 });
    await setDoc(doc(db, "products/draft"), { publication: "draft" });
    await setDoc(doc(db, "users/boss"), { role: "admin" });
    await setDoc(doc(db, "users/sam"), { role: "customer", fullName: "Sam" });
    await setDoc(doc(db, "orders/o1"), { customerId: "sam" });
    await setDoc(doc(db, "coupons/TEN"), { value: 10 });
    await setDoc(doc(db, "settings/store"), {});
  });
});

const anon = () => env.unauthenticatedContext();
const sam = () => env.authenticatedContext("sam");
const boss = () => env.authenticatedContext("boss");

describe("firestore rules", () => {
  it("shows published pieces and hides drafts", async () => {
    const db = anon().firestore();
    await assertSucceeds(getDoc(doc(db, "products/live")));
    await assertFails(getDoc(doc(db, "products/draft")));
    await assertFails(getDocs(collection(db, "products")));
    await assertSucceeds(getDocs(query(collection(db, "products"), where("publication", "==", "published"))));
  });
  it("lets nobody write products, settings or orders from a browser", async () => {
    for (const c of [anon(), sam(), boss()]) {
      const db = c.firestore();
      await assertFails(updateDoc(doc(db, "products/live"), { pricePence: 1 }));
      await assertFails(setDoc(doc(db, "settings/store"), { codEnabled: true }));
      await assertFails(setDoc(doc(db, "orders/x"), { customerId: "sam" }));
      await assertFails(updateDoc(doc(db, "orders/o1"), { status: "confirmed" }));
      await assertFails(setDoc(doc(db, "holds/live"), { orderId: "x" }));
    }
  });
  it("keeps private collections private", async () => {
    for (const db of [anon().firestore(), sam().firestore()])
      for (const path of ["orders/o1", "coupons/TEN", "holds/live", "subscribers/x", "rateLimits/x", "users/boss"])
        await assertFails(getDoc(doc(db, path)));
  });
  it("won't let anyone make themselves an admin", async () => {
    const db = sam().firestore();
    await assertFails(updateDoc(doc(db, "users/sam"), { role: "admin" }));
    await assertFails(deleteDoc(doc(db, "users/sam")));
    await assertSucceeds(updateDoc(doc(db, "users/sam"), { fullName: "Samira" }));
    const eve = env.authenticatedContext("eve").firestore();
    await assertFails(setDoc(doc(eve, "users/eve"), { role: "admin" }));
    await assertFails(setDoc(doc(eve, "users/other"), { role: "customer" }));
    await assertSucceeds(setDoc(doc(eve, "users/eve"), { role: "customer", fullName: "Eve", email: "e@x.uk", phone: "" }));
  });
});

describe("storage rules", () => {
  const png = new Uint8Array([137, 80, 78, 71]);
  const up = (c: ReturnType<typeof anon>, path: string, type = "image/webp", bytes = png) =>
    uploadBytes(ref(c.storage(), path), bytes, { contentType: type });

  it("only lets admins upload images", async () => {
    const id = `products/p${Date.now()}/1.webp`;
    await assertFails(up(anon(), id));
    await assertFails(up(sam(), id));
    await assertSucceeds(up(boss(), id));
    await assertSucceeds(getBytes(ref(anon().storage(), id)));
    await assertFails(up(boss(), id.replace("1.", "2."), "image/svg+xml"));
    await assertFails(up(boss(), id.replace("1.", "3."), "image/webp", new Uint8Array(5 * 1024 * 1024 + 1)));
    await assertFails(up(boss(), "elsewhere/x.webp"));
    await assertFails(deleteObject(ref(sam().storage(), id)));
    await assertFails(listAll(ref(anon().storage(), "products")));
  });
});
