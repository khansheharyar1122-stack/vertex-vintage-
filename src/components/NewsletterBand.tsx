"use client";

import { usePathname } from "next/navigation";
import { NewsletterForm } from "./NewsletterForm";

// Pages where someone is busy signing in, paying or checking an order.
const QUIET = ["/login", "/signup", "/checkout", "/account", "/order-confirmation", "/unsubscribe"];

export function NewsletterBand() {
  const pathname = usePathname();
  if (QUIET.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return (
    <div id="newsletter" className="border-b border-ink-line">
      <div className="wrap grid gap-6 py-10 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:py-14">
        <p className="headline text-[1.75rem] lg:text-4xl">One of each. Hear about them first.</p>
        <NewsletterForm />
      </div>
    </div>
  );
}
