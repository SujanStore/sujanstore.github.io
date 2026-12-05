import { STORE_CONFIG } from '../config/store';
import type { CartEntry, CustomerDetails, OrderReceipt, Product } from '../types';
import { formatNpr, formatPrice } from './catalog';
import { getCanonicalProductUrl } from './seo';

export function buildOrderReference(): string {
  const now = new Date();
  const stamp = `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SS-${stamp}-${rand}`;
}

export function buildOrderMessage(
  orderId: string,
  entries: CartEntry[],
  totalPieces: number,
  totalNpr: number,
  customer: CustomerDetails
): string {
  const lines = [
    `Namaste ${STORE_CONFIG.STORE_NAME},`,
    `New Order Request (${orderId})`,
    '',
    'Items:',
    ...entries.map(
      (entry, i) =>
        `${i + 1}. ${entry.product.name} (${entry.product.code}) × ${entry.quantity} — ${
          entry.product.price > 0 ? formatNpr(entry.subtotal) : 'Price on Inquiry'
        }`
    ),
    '',
    `Total Pieces: ${totalPieces}`,
    `Estimated Total: ${formatNpr(totalNpr)}`,
    '',
    'Delivery Details:',
    `Name: ${customer.fullName.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Address: ${customer.address.trim()}`,
  ];

  if (customer.notes.trim()) {
    lines.push(`Notes: ${customer.notes.trim()}`);
  }

  lines.push('', `Catalog: ${STORE_CONFIG.SITE_BASE_URL}`);
  return lines.join('\n');
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${STORE_CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildQuickProductWhatsAppUrl(product: Product, quantity = 1): string {
  const msg = [
    `Namaste ${STORE_CONFIG.STORE_NAME},`,
    `I would like to order / inquire about:`,
    `${product.name} (${product.code}) × ${quantity}`,
    `Price: ${formatPrice(product.price)}`,
    `Link: ${getCanonicalProductUrl(product.code)}`,
  ].join('\n');
  return buildWhatsAppUrl(msg);
}

export async function submitOrderEmailNotification(
  receipt: Omit<OrderReceipt, 'emailSent'>
): Promise<boolean> {
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${STORE_CONFIG.ORDER_EMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: `New Sujan Store Order ${receipt.orderId} — ${receipt.customer.fullName}`,
        _cc: STORE_CONFIG.ORDER_CC_EMAILS,
        _template: 'table',
        orderId: receipt.orderId,
        customerName: receipt.customer.fullName,
        phone: receipt.customer.phone,
        address: receipt.customer.address,
        notes: receipt.customer.notes || 'None',
        totalPieces: String(receipt.totalPieces),
        estimatedTotal: formatNpr(receipt.totalNpr),
        orderSummary: receipt.message,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
