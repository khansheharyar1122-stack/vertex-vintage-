import { expect, it } from "vitest";
import { niceMax } from "@/lib/nice-max";

it("tops the sales chart with a round number no bar can pass", () => {
  expect(niceMax(0)).toBe(1000);
  expect(niceMax(4550)).toBe(5000);
  expect(niceMax(5000)).toBe(5000);
  expect(niceMax(9100)).toBe(10000);
  expect(niceMax(120000)).toBe(200000);
});
