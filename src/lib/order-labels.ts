import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types";

export const ORDER_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  packing: "Being packed",
  dispatched: "On its way",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
  expired: "Expired",
};

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Not paid",
  processing: "Payment processing",
  in_review: "Being reviewed by PayPal",
  paid: "Paid",
  failed: "Not paid",
  refund_pending: "Refund due",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
};

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  stripe: "Card",
  paypal: "PayPal",
  cod: "Cash on delivery",
};
