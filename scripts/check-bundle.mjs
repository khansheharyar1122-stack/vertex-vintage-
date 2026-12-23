// Run after `npm run build`. Hosts like Vercel ship only the files Next traces,
// so a file the trace misses breaks the live server but not `npm start`.
// Copies just those files somewhere clean and loads the Firebase server SDK.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

const trace = ".next/server/app/api/health/route.js.nft.json";
const out = mkdtempSync(join(tmpdir(), "bundle-"));
for (const f of JSON.parse(readFileSync(trace, "utf8")).files) {
  const from = resolve(dirname(trace), f);
  const to = relative(process.cwd(), from);
  if (!to.startsWith("..") && !statSync(from).isDirectory()) cpSync(from, join(out, to));
}
const code = ["app", "auth", "firestore", "storage"].map((m) => `require("firebase-admin/${m}")`).join(";");
// The flag covers hosts that can't require() an ES module.
const run = spawnSync(process.execPath, ["--no-experimental-require-module", "-e", code], { cwd: out, encoding: "utf8" });
rmSync(out, { recursive: true, force: true });
if (run.status !== 0) {
  console.error("The deployed server would fail to start:\n" + run.stderr);
  process.exit(1);
}
console.log("Server files load on their own.");
