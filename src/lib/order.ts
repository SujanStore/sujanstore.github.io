import { STORE_CONFIG } from '../config/store';
import type { CartEntry, CustomerDetails, OrderReceipt, PaymentMethod, Product } from '../types';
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
  customer: CustomerDetails,
  paymentMethod: PaymentMethod = 'cod',
  paymentTxnId?: string
): string {
  const paymentLabel =
    paymentMethod === 'fonepay_qr'
      ? 'Fonepay QR (Terminal: 2222110019624167)'
      : paymentMethod === 'esewa_qr'
      ? 'eSewa QR (Phone: 9851237839)'
      : 'Cash on Delivery (COD)';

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
    `Payment: ${paymentLabel}`,
  ];

  if (paymentTxnId && paymentTxnId.trim()) {
    lines.push(`Txn / Ref: ${paymentTxnId.trim()}`);
  }

  lines.push(
    '',
    'Delivery Details:',
    `Name: ${customer.fullName.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Address: ${customer.address.trim()}`
  );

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

export function buildOrderMailtoUrl(
  receipt: Omit<OrderReceipt, 'emailSent'> | OrderReceipt
): string {
  const subject = `New Sujan Store Order ${receipt.orderId} — ${receipt.customer.fullName.trim()}`;
  const to = STORE_CONFIG.ORDER_EMAIL;
  const cc = STORE_CONFIG.ORDER_CC_EMAILS;
  const body = [
    `Namaste New Sujan Store Team,`,
    ``,
    `New Order Notification:`,
    `Order Reference: ${receipt.orderId}`,
    ``,
    `CUSTOMER DETAILS:`,
    `Name: ${receipt.customer.fullName.trim()}`,
    `Phone: ${receipt.customer.phone.trim()}`,
    `Delivery Address: ${receipt.customer.address.trim()}`,
    receipt.customer.notes?.trim() ? `Customer Notes: ${receipt.customer.notes.trim()}` : null,
    ``,
    `ORDER SUMMARY:`,
    ...receipt.entries.map(
      (entry, i) =>
        `${i + 1}. ${entry.product.name} (${entry.product.code}) × ${entry.quantity} — ${
          entry.product.price > 0 ? formatNpr(entry.subtotal) : 'Price on Inquiry'
        }`
    ),
    ``,
    `Total Pieces: ${receipt.totalPieces}`,
    `Estimated Total: ${formatNpr(receipt.totalNpr)}`,
    ``,
    `Catalog: ${STORE_CONFIG.SITE_BASE_URL}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const queryParts: string[] = [];
  if (cc) {
    queryParts.push(`cc=${encodeURIComponent(cc)}`);
  }
  queryParts.push(`subject=${encodeURIComponent(subject)}`);
  queryParts.push(`body=${encodeURIComponent(body)}`);

  return `mailto:${to}?${queryParts.join('&')}`;
}

export function buildGmailComposeUrl(
  receipt: Omit<OrderReceipt, 'emailSent'> | OrderReceipt
): string {
  const subject = `New Sujan Store Order ${receipt.orderId} — ${receipt.customer.fullName.trim()}`;
  const to = STORE_CONFIG.ORDER_EMAIL;
  const cc = STORE_CONFIG.ORDER_CC_EMAILS;
  const body = [
    `Namaste New Sujan Store Team,`,
    ``,
    `New Order Notification:`,
    `Order Reference: ${receipt.orderId}`,
    ``,
    `CUSTOMER DETAILS:`,
    `Name: ${receipt.customer.fullName.trim()}`,
    `Phone: ${receipt.customer.phone.trim()}`,
    `Delivery Address: ${receipt.customer.address.trim()}`,
    receipt.customer.notes?.trim() ? `Customer Notes: ${receipt.customer.notes.trim()}` : null,
    ``,
    `ORDER SUMMARY:`,
    ...receipt.entries.map(
      (entry, i) =>
        `${i + 1}. ${entry.product.name} (${entry.product.code}) × ${entry.quantity} — ${
          entry.product.price > 0 ? formatNpr(entry.subtotal) : 'Price on Inquiry'
        }`
    ),
    ``,
    `Total Pieces: ${receipt.totalPieces}`,
    `Estimated Total: ${formatNpr(receipt.totalNpr)}`,
    ``,
    `Catalog: ${STORE_CONFIG.SITE_BASE_URL}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
    cc,
    su: subject,
    body,
  });

  return `https://mail.google.com/mail/?${params.toString()}`;
}

export async function submitOrderEmailNotification(
  receipt: Omit<OrderReceipt, 'emailSent'>
): Promise<boolean> {
  const payload = {
    _subject: `New Sujan Store Order ${receipt.orderId} — ${receipt.customer.fullName}`,
    _cc: STORE_CONFIG.ORDER_CC_EMAILS,
    orderId: receipt.orderId,
    customerName: receipt.customer.fullName,
    phone: receipt.customer.phone,
    address: receipt.customer.address,
    notes: receipt.customer.notes || 'None',
    paymentMethod: receipt.paymentMethod || 'cod',
    paymentTxnId: receipt.paymentTxnId || 'None',
    totalPieces: String(receipt.totalPieces),
    estimatedTotal: formatNpr(receipt.totalNpr),
    orderSummary: receipt.message,
    itemsList: receipt.entries
      .map(
        (e) =>
          `${e.product.name} (${e.product.code}) × ${e.quantity} = ${
            e.product.price > 0 ? formatNpr(e.subtotal) : 'Inquiry'
          }`
      )
      .join('; '),
  };

  const postWithTimeout = async (url: string, bodyObj: unknown, timeoutMs = 4500) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(bodyObj),
        signal: controller.signal,
      });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  };

  // 1. Primary: FormSubmit relay (activated for ORDER_EMAIL and natively supports _cc to multiple recipients)
  const primaryOk = await postWithTimeout(
    `https://formsubmit.co/ajax/${STORE_CONFIG.ORDER_EMAIL}`,
    {
      ...payload,
      _template: 'table',
    },
    6000
  );
  if (primaryOk) {
    return true;
  }

  // 2. Secondary fallback: ShipMyForm relay (note: single-recipient only, does not support _cc)
  const secondaryOk = await postWithTimeout(
    `https://shipmyform.com/to/${STORE_CONFIG.ORDER_EMAIL}`,
    payload,
    4500
  );
  if (secondaryOk) {
    return true;
  }

  // 3. Tertiary fallback: Local/Fullstack dev backend proxy route if available
  try {
    const devProxyOk = await postWithTimeout('/api/orders/notify-email', payload, 2500);
    if (devProxyOk) {
      return true;
    }
  } catch {
    // Ignore in static hosting
  }

  return false;
}
