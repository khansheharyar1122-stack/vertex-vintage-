"use client";

import { useEffect, useState } from "react";

/** False on the server and first paint, so localStorage-backed state (bag,
 * wishlist) can't cause a hydration mismatch. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
