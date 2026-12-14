/**
 * Revision History:
 * - Build 2 (2026-12-14): Added concise Return & Exchange Policy notice above checkout actions.
 */
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added concise Return & Exchange Policy notice above checkout actions.
 */
import { type FormEvent, useEffect, useState } from 'react';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added concise Return & Exchange Policy notice above checkout actions.
 */
import { STORE_CONFIG } from '../config/store';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added concise Return & Exchange Policy notice above checkout actions.
 */
import { formatNpr, formatPrice } from '../lib/catalog';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added concise Return & Exchange Policy notice above checkout actions.
 */
import { buildGmailComposeUrl, buildOrderMailtoUrl } from '../lib/order';
import type { CartEntry, CustomerDetails, OrderReceipt, PaymentMethod } from '../types';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added concise Return & Exchange Policy notice above checkout actions.
 */
import { ProductImage } from './ProductImage';

interface BagDrawerProps {
  open: boolean;
  entries: CartEntry[];
  totalPieces: number;
  totalNpr: number;
  customer: CustomerDetails;
  isSignedIn: boolean;
  isSigningIn: boolean;
  isSubmittingOrder: boolean;
  orderReceipt: OrderReceipt | null;
  onClose: () => void;
  onDismissReceipt: () => void;
  onOpenProduct: (code: string) => void;
  onUpdateQty: (code: string, delta: number) => void;
  onRemoveItem: (code: string) => void;
  onUpdateCustomer: (next: CustomerDetails) => void;
  onSignInWithGoogle: () => Promise<void>;
  onOpenOrders: () => void;
  onOpenTracker?: (orderId?: string) => void;
  onOpenReturnPolicy?: () => void;
  onPlaceOrder: (
    mode: 'whatsapp' | 'copy',
    paymentMethod: PaymentMethod,
    paymentTxnId?: string
  ) => Promise<void>;
  onCopyText: (text: string, feedback: string) => void;
}

export function BagDrawer({
  open,
  entries,
  totalPieces,
  totalNpr,
  customer,
  isSignedIn,
  isSigningIn,
  isSubmittingOrder,
  orderReceipt,
  onClose,
  onDismissReceipt,
  onOpenProduct,
  onUpdateQty,
  onRemoveItem,
  onUpdateCustomer,
  onSignInWithGoogle,
  onOpenOrders,
  onOpenTracker,
  onOpenReturnPolicy,
  onPlaceOrder,
  onCopyText,
}: BagDrawerProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [paymentTxnId, setPaymentTxnId] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showFullQrModal, setShowFullQrModal] = useState(false);

  useEffect(() => {
    if (paymentMethod === 'fonepay_qr' || paymentMethod === 'esewa_qr') {
      const qrPayload = `fonepay://pay?pa=${STORE_CONFIG.PAYMENT_CONFIG.PHONE_PAYMENT}&pn=NewSujanStore&am=${totalNpr}&cu=NPR`;
      void QRCode.toDataURL(qrPayload, {
        width: 180,
        margin: 1,
        color: {
          dark: '#6B182C',
          light: '#FFFFFF',
        },
      }).then(setQrDataUrl);
    }
  }, [paymentMethod, totalNpr]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const validateAndSubmit = async (mode: 'whatsapp' | 'copy') => {
    if (!customer.fullName.trim()) {
      setValidationError('Please enter your full name.');
      return;
    }
    if (customer.phone.trim().replace(/\D/g, '').length < 7) {
      setValidationError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!customer.address.trim()) {
      setValidationError('Please enter your delivery address.');
      return;
    }
    setValidationError(null);
    await onPlaceOrder(mode, paymentMethod, paymentTxnId.trim() || undefined);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void validateAndSubmit('whatsapp');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#181314]/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag and Checkout"
        className="relative z-10 flex h-full w-full max-w-[480px] flex-col bg-[#FAF8F5] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6DFD6] bg-white px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#181314]">Shopping Bag</h2>
            <p className="text-xs text-[#61585A] tabular-nums">
              {entries.length} {entries.length === 1 ? 'item' : 'items'} · {totalPieces} pcs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DFD6] text-[#181314] transition-colors hover:bg-[#FAF8F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {orderReceipt ? (
            <div className="rounded-2xl border border-[#1B8A4B]/30 bg-white p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#1B8A4B]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#181314]">
                    Order {orderReceipt.orderId} Confirmed
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#61585A]">
                    Your order summary is ready. Send it directly on WhatsApp to confirm delivery
                    timing with our Kathmandu team.
                  </p>
                </div>
              </div>

              <div className="mt-5 divide-y divide-[#E6DFD6] rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-4 py-3 text-xs">
                {orderReceipt.entries.map((entry) => (
                  <div
                    key={entry.product.code}
                    className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0 truncate text-[#181314]">
                      {entry.product.name} × {entry.quantity}
                    </span>
                    <span className="shrink-0 font-semibold text-[#181314] tabular-nums">
                      {entry.product.price > 0 ? formatNpr(entry.subtotal) : 'Inquiry'}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2.5 text-sm font-bold text-[#6B182C] tabular-nums">
                  <span>Estimated Total</span>
                  <span>{formatNpr(orderReceipt.totalNpr)}</span>
                </div>
              </div>

              {/* Payment Mode Badge */}
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3.5 py-2 text-xs">
                <span className="text-[#61585A]">Payment Mode</span>
                <span className="font-semibold text-[#181314]">
                  {orderReceipt.paymentMethod === 'fonepay_qr' || orderReceipt.paymentMethod === 'esewa_qr'
                    ? 'Fonepay / eSewa QR (Prepaid)'
                    : 'Cash on Delivery (COD)'}
                  {orderReceipt.paymentTxnId ? ` · Ref: ${orderReceipt.paymentTxnId}` : ''}
                </span>
              </div>

              {/* Fonepay Official Standee QR Quick Action on Receipt */}
              {(orderReceipt.paymentMethod === 'fonepay_qr' || orderReceipt.paymentMethod === 'esewa_qr') && (
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#C4161C]/30 bg-[#FFF5F5] p-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/fonepay_qr.png"
                      alt="Official Fonepay QR"
                      className="h-11 w-9 rounded-md border border-[#E6DFD6] object-cover"
                    />
                    <div>
                      <span className="font-bold text-[#C4161C]">Official Fonepay Standee QR</span>
                      <p className="text-[11px] text-[#61585A]">
                        Terminal: <strong className="font-mono text-[#181314]">2222110019624167</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFullQrModal(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#C4161C] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#9E1015]"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>View QR</span>
                  </button>
                </div>
              )}

              {/* Email Notification Status */}
              <div
                className={`mt-3 flex items-start gap-2.5 rounded-xl p-3 text-xs leading-relaxed ${
                  orderReceipt.emailSent
                    ? 'border border-[#1B8A4B]/20 bg-[#F0FDF4] text-[#146C3A]'
                    : 'border border-[#D97706]/20 bg-[#FFFBEB] text-[#92400E]'
                }`}
              >
                {orderReceipt.emailSent ? (
                  <>
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1B8A4B]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">Automatic email notification dispatched</span>
                      <p className="mt-0.5 text-[11px] opacity-90">
                        Dispatched to store owner (<strong>{STORE_CONFIG.ORDER_EMAIL}</strong>).
                      </p>
                      <p className="mt-1 text-[11px] opacity-80">
                        <em>Tip: If not yet in your primary inbox, check your Gmail <strong>Spam / Junk</strong> folder for an activation email from <strong>ShipMyForm</strong> to enable instant delivery.</em>
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">Direct email options ready</span>
                      <p className="mt-0.5 text-[11px] opacity-90">
                        Tap &ldquo;Email App&rdquo; or &ldquo;Open in Gmail&rdquo; below to send directly from your account, or confirm on WhatsApp.
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                <a
                  href={orderReceipt.whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1B8A4B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#146C3A]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open WhatsApp to Send Order</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>

                {onOpenTracker && (
                  <button
                    type="button"
                    onClick={() => {
                      onDismissReceipt();
                      onClose();
                      onOpenTracker(orderReceipt.orderId);
                    }}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#181314]/20 bg-white px-5 text-sm font-semibold text-[#181314] transition-colors hover:border-[#6B182C] hover:text-[#6B182C]"
                  >
                    <Search className="h-4 w-4 text-[#6B182C]" aria-hidden="true" />
                    <span>Track Order Status ({orderReceipt.orderId})</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={orderReceipt.mailtoUrl || buildOrderMailtoUrl(orderReceipt)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#6B182C]/30 bg-[#FAF8F5] px-2.5 text-xs font-semibold text-[#6B182C] transition-colors hover:bg-[#F9EFF1]"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Email App</span>
                  </a>

                  <a
                    href={orderReceipt.gmailUrl || buildGmailComposeUrl(orderReceipt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#6B182C]/30 bg-[#FAF8F5] px-2.5 text-xs font-semibold text-[#6B182C] transition-colors hover:bg-[#F9EFF1]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Open in Gmail</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onCopyText(orderReceipt.message, 'Order summary copied to clipboard.')
                  }
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD6] bg-white px-5 text-sm font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C]"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Order Details</span>
                </button>

                {isSignedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      onDismissReceipt();
                      onClose();
                      onOpenOrders();
                    }}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#6B182C]/30 bg-[#FAF8F5] px-5 text-sm font-semibold text-[#6B182C] transition-colors hover:bg-[#F9EFF1]"
                  >
                    View in Purchase History
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onDismissReceipt();
                    onClose();
                  }}
                  className="w-full pt-2 text-center text-xs font-semibold text-[#6B182C] hover:underline"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-2xl border border-[#E6DFD6] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F9EFF1] text-[#6B182C]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[#181314]">
                Your bag is empty
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-sm text-[#61585A]">
                Explore handcrafted Jari Malas, Makhmal clutches, bridal Ghumto, and Nariwol sets.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Itemized List */}
              <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4">
                <div className="divide-y divide-[#E6DFD6]">
                  {entries.map(({ product, quantity, subtotal }) => (
                    <div key={product.code} className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProduct(product.code);
                        }}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F3EFE8]"
                      >
                        <ProductImage
                          src={product.images[0] ?? ''}
                          alt={product.name}
                          label={product.name}
                          className="h-full w-full"
                        />
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(product.code);
                              }}
                              className="line-clamp-1 text-left text-sm font-semibold text-[#181314] hover:text-[#6B182C]"
                            >
                              {product.name}
                            </button>
                            <p className="text-xs text-[#61585A] tabular-nums">
                              {product.code} · {formatPrice(product.price)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.code)}
                            aria-label={`Remove ${product.name}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#61585A] transition-colors hover:bg-[#FAF8F5] hover:text-[#6B182C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[#E6DFD6] bg-[#FAF8F5]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.code, -1)}
                              aria-label={`Decrease quantity of ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center text-[#181314] hover:text-[#6B182C]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-semibold text-[#181314] tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.code, 1)}
                              aria-label={`Increase quantity of ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center text-[#181314] hover:text-[#6B182C]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-[#6B182C] tabular-nums">
                            {product.price > 0 ? formatNpr(subtotal) : 'Inquiry'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Subtotal */}
                <div className="mt-4 border-t border-[#E6DFD6] pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#181314]">Estimated Total</span>
                    <span className="text-xl font-bold text-[#6B182C] tabular-nums">
                      {formatNpr(totalNpr)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#F5ECD7]/70 px-3 py-2 text-xs font-medium text-[#47330A]">
                    <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Free Kathmandu Valley Delivery · COD &amp; Digital Payment</span>
                  </div>
                </div>
              </div>

              {/* Delivery Details Checkout Form */}
              <div className="rounded-2xl border border-[#E6DFD6] bg-white p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#181314]">
                    Delivery Details
                  </h3>
                  {!isSignedIn && (
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() => void onSignInWithGoogle()}
                      className="text-xs font-semibold text-[#6B182C] hover:underline disabled:opacity-60 whitespace-nowrap"
                    >
                      {isSigningIn ? 'Signing in...' : 'Sign in to save history'}
                    </button>
                  )}
                </div>
                <form onSubmit={handleFormSubmit} className="mt-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="bag-full-name"
                      className="block text-xs font-semibold text-[#181314]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="bag-full-name"
                      type="text"
                      value={customer.fullName}
                      onChange={(e) =>
                        onUpdateCustomer({ ...customer, fullName: e.target.value })
                      }
                      placeholder="Enter your full name"
                      className="mt-1 h-11 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3.5 text-sm text-[#181314] placeholder:text-[#61585A] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bag-phone"
                      className="block text-xs font-semibold text-[#181314]"
                    >
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      id="bag-phone"
                      type="tel"
                      value={customer.phone}
                      onChange={(e) => onUpdateCustomer({ ...customer, phone: e.target.value })}
                      placeholder="98XXXXXXXX"
                      className="mt-1 h-11 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3.5 text-sm text-[#181314] placeholder:text-[#61585A] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bag-address"
                      className="block text-xs font-semibold text-[#181314]"
                    >
                      Delivery Address *
                    </label>
                    <input
                      id="bag-address"
                      type="text"
                      value={customer.address}
                      onChange={(e) => onUpdateCustomer({ ...customer, address: e.target.value })}
                      placeholder="Tole, Area, City / Landmark"
                      className="mt-1 h-11 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3.5 text-sm text-[#181314] placeholder:text-[#61585A] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Payment Method Option */}
                  <div>
                    <label className="block text-xs font-semibold text-[#181314]">
                      Payment Option *
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cod')}
                        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                          paymentMethod === 'cod'
                            ? 'border-[#6B182C] bg-[#F9EFF1] text-[#6B182C]'
                            : 'border-[#E6DFD6] bg-[#FAF8F5] text-[#181314] hover:border-[#6B182C]/40'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-xs">
                          <Banknote className="h-3.5 w-3.5 shrink-0" />
                          <span>Cash on Delivery</span>
                        </div>
                        <span className="mt-0.5 text-[10px] text-[#61585A]">
                          Pay at doorstep in Kathmandu
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('fonepay_qr')}
                        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                          paymentMethod === 'fonepay_qr' || paymentMethod === 'esewa_qr'
                            ? 'border-[#6B182C] bg-[#F9EFF1] text-[#6B182C]'
                            : 'border-[#E6DFD6] bg-[#FAF8F5] text-[#181314] hover:border-[#6B182C]/40'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-xs">
                          <QrCode className="h-3.5 w-3.5 shrink-0" />
                          <span>Fonepay / eSewa QR</span>
                        </div>
                        <span className="mt-0.5 text-[10px] text-[#61585A]">
                          Scan &amp; prepay via mobile app
                        </span>
                      </button>
                    </div>

                    {(paymentMethod === 'fonepay_qr' || paymentMethod === 'esewa_qr') && (
                      <div className="mt-2.5 rounded-xl border border-[#C4161C]/25 bg-[#FAF8F5] p-3 text-xs">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => setShowFullQrModal(true)}
                            className="group relative h-24 w-18 shrink-0 overflow-hidden rounded-xl border border-[#E6DFD6] bg-white p-1 shadow-xs transition-transform hover:scale-105"
                            title="Click to enlarge official Fonepay QR"
                          >
                            <img
                              src="/fonepay_qr.png"
                              alt="New Sujan Store Official Fonepay QR Code"
                              className="h-full w-full object-cover rounded-lg"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg text-[10px] font-bold text-white">
                              Enlarge
                            </span>
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="rounded bg-[#C4161C] px-1.5 py-0.5 text-[10px] font-bold text-white tracking-wider">
                                FONEPAY
                              </span>
                              <span className="text-[10px] text-[#61585A]">
                                NRB Approved · Nayabazar
                              </span>
                            </div>
                            <p className="mt-1 font-semibold text-[#181314] text-xs">
                              NEW SUJAN STORE
                            </p>
                            <p className="text-[11px] text-[#61585A]">
                              Terminal: <strong className="font-mono text-[#181314]">2222110019624167</strong>
                            </p>
                            <div className="mt-1 flex items-baseline justify-between border-t border-[#E6DFD6] pt-1">
                              <span className="text-[11px] text-[#61585A]">Total:</span>
                              <span className="font-bold text-[#6B182C] text-sm tabular-nums">
                                {formatNpr(totalNpr)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowFullQrModal(true)}
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#C4161C] hover:underline"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span>Enlarge &amp; Scan Official QR</span>
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 border-t border-[#E6DFD6] pt-2">
                          <label
                            htmlFor="bag-payment-txn"
                            className="block text-[11px] font-semibold text-[#181314]"
                          >
                            Transaction ID / Reference (Optional)
                          </label>
                          <input
                            id="bag-payment-txn"
                            type="text"
                            value={paymentTxnId}
                            onChange={(e) => setPaymentTxnId(e.target.value)}
                            placeholder="e.g. 12345678 (or send screenshot on WhatsApp)"
                            className="mt-1 h-8 w-full rounded-md border border-[#E6DFD6] bg-white px-2.5 text-xs text-[#181314] focus:border-[#6B182C] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bag-notes"
                      className="block text-xs font-semibold text-[#181314]"
                    >
                      Notes (Optional)
                    </label>
                    <textarea
                      id="bag-notes"
                      rows={2}
                      value={customer.notes}
                      onChange={(e) => onUpdateCustomer({ ...customer, notes: e.target.value })}
                      placeholder="Preferred color, size, or delivery instructions"
                      className="mt-1 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#181314] placeholder:text-[#61585A] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {validationError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#6B182C]/30 bg-[#F9EFF1] px-3.5 py-2.5 text-xs font-medium text-[#6B182C]"
                    >
                      {validationError}
                    </p>
                  )}

                  <div className="rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 py-2 text-[11px] leading-relaxed text-[#61585A]">
                    <span>
                      Policy: No return or exchange on items. Exchange is only accepted on shoes if
                      the size is not correct.
                    </span>{' '}
                    {onOpenReturnPolicy && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenReturnPolicy();
                        }}
                        className="font-semibold text-[#6B182C] hover:underline"
                      >
                        View Return Policy
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={isSubmittingOrder}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1B8A4B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#146C3A] disabled:opacity-60"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isSubmittingOrder
                          ? 'Preparing Order...'
                          : 'Place Order & Send on WhatsApp'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmittingOrder}
                      onClick={() => void validateAndSubmit('copy')}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E6DFD6] bg-white px-5 text-sm font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C] disabled:opacity-60"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Place Order &amp; Copy Details</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Official Fonepay Merchant Standee Modal */}
      {showFullQrModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Sujan Store Official Fonepay QR Code"
          className="fixed inset-0 z-60 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/75 backdrop-blur-xs transition-opacity"
            onClick={() => setShowFullQrModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-[#E6DFD6] text-center overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E6DFD6] pb-3 text-left">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#C4161C] px-1.5 py-0.5 text-[10px] font-bold text-white tracking-wider">
                    FONEPAY
                  </span>
                  <span className="text-[10px] text-[#61585A]">NRB Approved</span>
                </div>
                <h3 className="font-display font-semibold text-base text-[#181314] mt-0.5">
                  NEW SUJAN STORE
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFullQrModal(false)}
                aria-label="Close QR modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD6] text-[#61585A] hover:bg-[#FAF8F5] hover:text-[#181314]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-3 overflow-hidden rounded-xl border border-[#E6DFD6] bg-white p-2">
              <img
                src="/fonepay_qr.png"
                alt="New Sujan Store Official Fonepay QR"
                className="mx-auto max-h-[380px] w-full object-contain rounded-lg shadow-xs"
              />
            </div>

            <div className="rounded-xl bg-[#FAF8F5] p-3 text-xs text-[#181314] space-y-1">
              <div className="flex items-baseline justify-between border-b border-[#E6DFD6] pb-1.5">
                <span className="text-[#61585A]">Terminal ID:</span>
                <span className="font-mono font-bold text-[#181314]">2222110019624167</span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-[#61585A]">Payable Total:</span>
                <span className="font-bold text-[#6B182C] text-sm tabular-nums">
                  {formatNpr(orderReceipt ? orderReceipt.totalNpr : totalNpr)}
                </span>
              </div>
              <p className="text-[10px] text-[#61585A] pt-1 leading-relaxed">
                Scan with any Nepali Mobile Banking app (NIC Asia, Global IME, Nabil, Prabhu, Sanima, etc.), eSewa, Khalti, or Fonepay.
              </p>
            </div>

            <div className="mt-4 flex gap-2">
              <a
                href="/fonepay_qr.png"
                download="New-Sujan-Store-Fonepay-QR.png"
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#6B182C] text-xs font-semibold text-white hover:bg-[#4D0F1E] transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Save QR Image</span>
              </a>
              <button
                type="button"
                onClick={() => setShowFullQrModal(false)}
                className="flex-1 inline-flex h-10 items-center justify-center rounded-xl border border-[#E6DFD6] bg-white text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
