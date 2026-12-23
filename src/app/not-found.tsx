import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-ink text-bone">
      <div className="wrap w-full py-4">
        <Link href="/" aria-label="Vertex Vintage home">
          <Image src="/brand/mark.png" alt="" width={444} height={276} className="h-10 w-auto" />
        </Link>
      </div>
      <div className="wrap flex w-full flex-1 flex-col items-start justify-center gap-5 pb-24">
        <h1 className="headline text-[2rem] sm:text-5xl">That page isn’t here</h1>
        <p className="max-w-md text-lg text-bone-muted">
          The link may be old, or the piece may have been taken down.
        </p>
        <div className="flex gap-3">
          <ButtonLink href="/products" variant="inverse">
            Shop all
          </ButtonLink>
          <ButtonLink href="/" variant="inverse-outline">
            Homepage
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
