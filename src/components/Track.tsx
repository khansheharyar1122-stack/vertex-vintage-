"use client";

import { useEffect } from "react";
import { trackOnly } from "@/lib/analytics";

type Item = { sku: string; title: string; pricePence: number };

/** Tells Google Analytics which pieces a list showed, if the visitor has agreed to it. */
export function TrackList({ name, items }: { name: string; items: Item[] }) {
  const key = items.map((i) => i.sku).join();
  useEffect(() => {
    trackOnly("view_item_list", {
      item_list_name: name,
      items: items.map((i, n) => ({ item_id: i.sku, item_name: i.title, price: i.pricePence / 100, index: n })),
    });
    // The pieces themselves decide, not a new array with the same ones in it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, key]);
  return null;
}

export function TrackSearch({ term, results }: { term: string; results: number }) {
  useEffect(() => {
    // People sometimes search for an email or order number. Those stay here.
    if (!/@|\d{5,}/.test(term)) trackOnly("search", { search_term: term, results });
  }, [term, results]);
  return null;
}
