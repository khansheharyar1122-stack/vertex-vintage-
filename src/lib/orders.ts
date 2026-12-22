"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Order } from "@/types";

const SHIPPING_FLAT_RATE = 250;
const FREE_SHIPPING_THRESHOLD = 3500;

interface OrderState {
  orders: Order[];
  addOrder: (order: Order) => void;
  getOrder: (id: string) => Order | undefined;
}

// Local order history only, for the demo — see "Known gaps" in the README.
// Once orders are written to Firestore in the checkout server action, this
// store becomes a thin cache/read-through instead of the source of truth.
export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      addOrder: (order) => set((state) => ({ orders: [order, ...state.orders] })),
      getOrder: (id) => get().orders.find((o) => o.id === id || o.orderNumber === id),
    }),
    { name: "trendora-orders" }
  )
);

// Shared by both the checkout preview (client) and the server action's
// authoritative recalculation — keep this pure and side-effect-free.
export function computeShipping(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
}
