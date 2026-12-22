import type { Metadata } from "next";
import { WishlistClient } from "./WishlistClient";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div className="wrap pb-20 pt-10 lg:pt-14">
      <h1 className="headline mb-8 text-4xl sm:text-5xl">Wishlist</h1>
      <WishlistClient />
    </div>
  );
}
