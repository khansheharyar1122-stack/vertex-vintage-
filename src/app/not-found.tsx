import Link from "next/link";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-content flex-col items-center gap-4 px-margin-mobile py-24 text-center">
      <Icon name="error" size={40} className="text-on-surface-variant" />
      <h1 className="font-display text-2xl font-bold uppercase text-on-surface">
        404 — Garment Not Found
      </h1>
      <p className="max-w-sm text-sm text-on-surface-variant">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <div className="flex gap-3">
        <Link href="/">
          <Button>Back to Home</Button>
        </Link>
        <Link href="/products">
          <Button variant="secondary">Shop All</Button>
        </Link>
      </div>
    </div>
  );
}
