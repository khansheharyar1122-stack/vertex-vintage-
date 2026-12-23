"use client";

import clsx from "clsx";
import { ButtonLink } from "@/components/Button";
import { Icon } from "@/components/Icon";
import type { Dashboard, SetupId } from "@/lib/actions/admin";

type How = { why: string; href?: string; go?: string; steps?: (site: string) => string[] };

const inVercel = (...names: string[]) =>
  `In Vercel, open your project, then Settings, then Environment Variables. Add ${names.join(" and ")}.`;
const REDEPLOY = "Open Deployments and choose Redeploy, so the shop picks it up.";

const HOW: Record<SetupId, How> = {
  business: { why: "UK online shops must publish who they are and where.", href: "/admin/settings#business", go: "Add your details" },
  contact: { why: "Customers must be able to reach you. New order alerts go here too.", href: "/admin/settings#contact", go: "Add your email" },
  delivery: { why: "Name, delivery time and price for each option at checkout.", href: "/admin/settings#delivery", go: "Add delivery" },
  products: { why: "Photos, measurements, condition and price. One piece at a time.", href: "/admin/products/new", go: "Add a product" },
  pay: {
    why: "Connect Stripe to take cards.",
    steps: (site) => [
      "Create an account at stripe.com with your business details.",
      "In Stripe, open Developers, then API keys, and copy the secret key.",
      `Under Webhooks, add ${site}/api/webhooks/stripe with these events: checkout.session.completed, checkout.session.expired, charge.refunded, charge.dispute.created, charge.dispute.closed. Copy its signing secret.`,
      inVercel("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"),
      REDEPLOY,
    ],
  },
  emails: {
    why: "Sends order confirmations and delivery updates.",
    steps: () => [
      "Create an account at resend.com and verify your own web domain there.",
      "Create an API key and copy it.",
      inVercel("RESEND_API_KEY", "EMAIL_FROM") + " EMAIL_FROM looks like: Vertex Vintage <orders@yourdomain.co.uk>",
      REDEPLOY,
    ],
  },
  address: {
    why: "Payment pages and emails send customers back to this address.",
    steps: (site) => [inVercel("NEXT_PUBLIC_SITE_URL").replace("Add", "Set") + ` Use ${site}`, REDEPLOY],
  },
  cleanup: { why: "Clears expired orders and retries failed emails each day.", steps: () => [inVercel("CRON_SECRET") + " Use a long random password.", REDEPLOY] },
  links: { why: "Protects the private order links sent to guests.", steps: () => [inVercel("ORDER_LINK_SECRET") + " Use a long random password.", REDEPLOY] },
  photo: { why: "Fills the top of the homepage. Without one, your pieces hang on a rail there.", href: "/admin/homepage", go: "Add a photo" },
};

export function SetupGuide({ setup }: { setup: Dashboard["setup"] }) {
  const required = setup.filter((s) => s.required);
  const done = required.filter((s) => s.done).length;
  const ready = done === required.length;
  const next = setup.find((s) => !s.done && s.required)?.id;
  const site = typeof window === "undefined" ? "" : window.location.origin;
  const todo = setup.filter((s) => !s.done);
  const finished = setup.filter((s) => s.done);

  return (
    <section className="overflow-hidden rounded border border-outline-variant bg-surface-container-lowest">
      <div className="bg-ink p-5 text-bone sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 className="headline text-2xl sm:text-3xl">{ready ? "Your shop is ready to take orders" : "Get your shop open"}</h2>
          <p className="tabular-nums text-bone-muted">
            {done} of {required.length} done
          </p>
        </div>
        <div role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={done} className="mt-5 flex gap-1">
          {required.map((s, i) => (
            <span key={s.id} className={clsx("h-2 flex-1 rounded-sm", i < done ? "bg-accent-light" : "bg-ink-line")} />
          ))}
        </div>
      </div>
      <ul className="divide-y divide-outline-variant">
        {todo.map((s) => {
          const how = HOW[s.id];
          return (
            <li key={s.id} className="flex gap-4 px-5 py-4 sm:px-7">
              <span aria-hidden="true" className="mt-0.5 h-6 w-6 flex-shrink-0 rounded-full border border-outline" />
              <div className="min-w-0 flex-1 sm:flex sm:items-start sm:justify-between sm:gap-6">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {s.label}
                    {!s.required && <span className="font-normal text-on-surface-variant"> (optional)</span>}
                  </p>
                  <p className="mt-0.5 text-sm text-on-surface-variant">{how.why}</p>
                  {how.steps && (
                    <details className="group mt-1">
                      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-1 text-sm font-semibold underline underline-offset-4 [&::-webkit-details-marker]:hidden">
                        Show me how <Icon name="expand" size={18} className="transition-transform group-open:rotate-180" />
                      </summary>
                      <ol className="mt-1 list-decimal space-y-2 pb-2 pl-5 text-sm [overflow-wrap:anywhere]">
                        {how.steps(site).map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>
                {how.href && (
                  <ButtonLink href={how.href} size="sm" variant={s.id === next ? "primary" : "secondary"} className="mt-3 flex-shrink-0 sm:mt-0">
                    {how.go}
                  </ButtonLink>
                )}
              </div>
            </li>
          );
        })}
        {finished.length > 0 && (
          <li className="flex flex-wrap gap-x-6 gap-y-2 bg-surface-container-low px-5 py-4 text-sm text-on-surface-variant sm:px-7">
            <span className="sr-only">Done:</span>
            {finished.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5">
                <Icon name="check" size={16} className="text-accent" /> {s.label}
              </span>
            ))}
          </li>
        )}
      </ul>
    </section>
  );
}
