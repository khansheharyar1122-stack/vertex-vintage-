import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

const ready = async (url: string, vercel: string) => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL", vercel);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", url);
  return (await import("@/lib/site")).isSiteUrlReady;
};

it("rejects a localhost address on the live host, but allows it on your own computer", async () => {
  expect(await ready("https://shop.example", "1")).toBe(true);
  expect(await ready("http://localhost:3000", "1")).toBe(false);
  expect(await ready("https://localhost:3000", "1")).toBe(false);
  expect(await ready("http://localhost:3000", "")).toBe(true);
  expect(await ready("", "")).toBe(false);
});
