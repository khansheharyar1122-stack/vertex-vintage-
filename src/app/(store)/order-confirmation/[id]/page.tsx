"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Order } from "@/types";
import { useOrderStore } from "@/lib/orders";
import { orderAssistanceLink } from "@/lib/whatsapp";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";

export default function OrderConfirmationPage({ params }: { params: { id: string } }) {
  const getOrder = useOrderStore((s) => s.getOrder);
  const [order, setOrder] = useState<Order | null | undefined>(undefined);

  useEffect(() => {
    setOrder(getOrder(params.id) ?? null);
  }, [params.id, getOrder]);

  if (order === undefined) return null;

  if (order === null) {
    return (
      <div className="mx-auto flex max-w-content flex-col items-center gap-4 px-margin-mobile py-24 text-center">
        <Icon name="error" size={36} className="text-on-surface-variant" />
        <p className="text-sm text-on-surface-variant">We couldn&apos;t find that order.</p>
        <Link href="/products">
          <Button variant="secondary">Continue Shopping</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-content px-margin-mobile py-10 lg:px-margin">
      <div className="rounded-md border border-accent bg-accent/10 p-6">
        <div className="flex items-center gap-3">
          <Icon name="check_circle" className="text-accent" size={32} />
          <div>
            <h1 className="font-display text-xl font-bold uppercase text-on-surface sm:text-2xl">
              Order Confirmed
            </h1>
            <p className="text-xs text-on-surface-variant">
              Order #{order.orderNumber} &middot; Placed today
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
            Ordered Garments &middot; {order.items.length} items
          </h2>
          <ul className="flex flex-col gap-4">
            {order.items.map((line) => (
              <li
                key={line.sku}
                className="flex gap-3 border-b border-outline-variant pb-4"
              >
                <div className="relative h-16 w-14 flex-shrink-0 overflow-hidden rounded-sm bg-surface-container-high">
                  {line.image && (
                    <Image src={line.image} alt={line.name} fill className="object-cover" />
                  )}
                </div>
                <div className="flex flex-1 items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{line.name}</p>
                    <p className="text-xs text-on-surface-variant">
                      {line.color} / {line.size} &middot; Qty {line.quantity}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-sm font-semibold text-on-surface">
                    {formatPKR(line.unitPrice * line.quantity)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <h2 className="mb-2 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
              Destination Logistics
            </h2>
            <p className="text-sm text-on-surface">{order.shippingAddress.fullName}</p>
            <p className="text-sm text-on-surface-variant">{order.shippingAddress.phone}</p>
            <p className="text-sm text-on-surface-variant">
              {order.shippingAddress.addressLine}
              {order.shippingAddress.landmark ? `, ${order.shippingAddress.landmark}` : ""}
            </p>
            <p className="text-sm text-on-surface-variant">
              {order.shippingAddress.area ? `${order.shippingAddress.area}, ` : ""}
              {order.shippingAddress.city}
            </p>
          </div>
        </div>

        <aside className="h-fit rounded-md border border-outline-variant bg-surface-container-lowest p-5">
          <h2 className="mb-4 font-display text-xs font-semibold uppercase tracking-wide text-on-surface">
            Payment Method &amp; Protocol
          </h2>
          <div className="flex items-center gap-2 text-sm text-on-surface">
            <Icon name="payments" className="text-accent" size={18} />
            Cash on Delivery (COD)
          </div>

          <div className="mt-5 flex flex-col gap-2 border-t border-outline-variant pt-4 text-sm">
            <div className="flex justify-between text-on-surface-variant">
              <span>Subtotal</span>
              <span>{formatPKR(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-accent">
                <span>Discount</span>
                <span>−{formatPKR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-on-surface-variant">
              <span>Shipping</span>
              <span>{order.shipping === 0 ? "Free" : formatPKR(order.shipping)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-outline-variant pt-3 font-display text-base font-bold text-on-surface">
              <span>Total Payable</span>
              <span className="text-accent">{formatPKR(order.total)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            {orderAssistanceLink(order.orderNumber) && (
              <a
                href={orderAssistanceLink(order.orderNumber)!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-sm border border-outline-variant py-3 text-xs font-display font-semibold uppercase tracking-wide text-on-surface hover:border-accent hover:text-accent"
              >
                <Icon name="chat" size={16} /> Order Assistance via WhatsApp
              </a>
            )}
            <Link href="/account">
              <Button variant="secondary" fullWidth>
                View My Orders
              </Button>
            </Link>
            <Link href="/products">
              <Button fullWidth>Continue Shopping</Button>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
