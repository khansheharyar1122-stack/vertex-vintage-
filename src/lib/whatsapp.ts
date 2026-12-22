// Optional WhatsApp support. There is deliberately no fallback number: without
// NEXT_PUBLIC_WHATSAPP_NUMBER every link is null and callers hide the button,
// so a missing setting can never send customers to a stranger.
const NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

function waLink(message: string): string | null {
  return NUMBER ? `https://wa.me/${NUMBER}?text=${encodeURIComponent(message)}` : null;
}

export const generalInquiryLink = () => waLink("Hi Vertex Vintage, I have a question.");

export const productInquiryLink = (title: string, sku: string) =>
  waLink(`Hi Vertex Vintage, I have a question about ${title} (${sku}).`);

export const orderAssistanceLink = (orderNumber: string) =>
  waLink(`Hi Vertex Vintage, I have a question about my order ${orderNumber}.`);
