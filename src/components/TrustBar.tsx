import { Icon } from "./Icon";

const ITEMS = [
  { icon: "payments", title: "Cash on Delivery", desc: "Pay upon door arrival nationwide" },
  { icon: "sync_alt", title: "7-Day Exchange", desc: "Hassle-free sizing adjustments" },
  { icon: "bolt", title: "Express Shipping", desc: "Dispatched in 24 to 48 hours" },
  { icon: "verified", title: "100% Authentic", desc: "Engineered technical grade" },
];

export function TrustBar() {
  return (
    <div className="border-y border-outline-variant bg-surface-container-lowest">
      <div className="mx-auto grid max-w-content grid-cols-2 gap-6 px-margin-mobile py-8 lg:grid-cols-4 lg:px-margin">
        {ITEMS.map((item) => (
          <div key={item.title} className="flex flex-col items-center gap-2 text-center">
            <Icon name={item.icon} className="text-accent" size={28} />
            <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
              {item.title}
            </p>
            <p className="hidden text-xs text-on-surface-variant sm:block">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
