import { PageWrap } from "@/components/PageWrap";
import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { WishlistClient } from "./WishlistClient";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <PageWrap>
      <PageTitle title="Wishlist" />
      <WishlistClient />
    </PageWrap>
  );
}
