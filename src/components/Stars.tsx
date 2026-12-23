import { Icon } from "./Icon";

export function Stars({ rating, size = 18 }: { rating: number; size?: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={size} filled={n <= Math.round(rating)} className={n <= Math.round(rating) ? undefined : "opacity-40"} />
      ))}
    </span>
  );
}
