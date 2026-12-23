import path from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": path.join(root, "src"),
      // Next's import guard has nothing to guard outside a bundler.
      "server-only": path.join(root, "tests/empty.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    // Integration files share one Firestore emulator and wipe it between tests.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
    env: {
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-vertex",
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "demo-vertex.appspot.com",
      NEXT_PUBLIC_SITE_URL: "https://shop.test",
      ORDER_LINK_SECRET: "test-only-secret-that-is-long-enough-1234",
    },
  },
});
