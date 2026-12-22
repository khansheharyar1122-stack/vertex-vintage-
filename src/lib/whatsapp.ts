// Single source of truth for the WhatsApp number and message formats.
//
// IMPORTANT: there is no fallback number here on purpose. An earlier version
// of this file fell back to a plausible-looking Pakistani mobile number,
// which — if ever deployed without NEXT_PUBLIC_WHATSAPP_NUMBER set — would
// have silently sent real customer messages to a stranger's phone. Callers
// must check `isWhatsAppConfigured` and hide/disable the relevant UI when
// it's false, rather than rendering a link built from a guessed number.
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
export const isWhatsAppConfigured = WHATSAPP_NUMBER.length > 0;

function waLink(message: string): string | null {
  if (!isWhatsAppConfigured) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function productInquiryLink(params: {
  productName: string;
  sku: string;
  color?: string;
  size?: string | null;
  quantity: number;
}): string | null {
  const { productName, sku, color, size, quantity } = params;
  return waLink(
    `Hi Trendora! I'm interested in ${productName} (SKU: ${sku})${
      color ? `, color: ${color}` : ""
    }${size ? `, size: ${size}` : ""}, quantity: ${quantity}. Is it available?`
  );
}

export function checkoutAssistanceLink(itemCount: number, total: string): string | null {
  return waLink(
    `Hi Trendora! I need help completing my order (${itemCount} item${
      itemCount === 1 ? "" : "s"
    }, total ${total}). Can someone assist me with checkout?`
  );
}

export function orderAssistanceLink(orderNumber: string): string | null {
  return waLink(
    `Hi Trendora! I have a question about my order #${orderNumber}.`
  );
}
