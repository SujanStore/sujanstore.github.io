import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { formatNpr, formatPrice } from '../lib/catalog';
import { buildOrderMailtoUrl } from '../lib/order';
import type { CartEntry, CustomerDetails, OrderReceipt } from '../types';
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
  onPlaceOrder: (mode: 'whatsapp' | 'copy') => Promise<void>;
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
  onPlaceOrder,
  onCopyText,
}: BagDrawerProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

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
    await onPlaceOrder(mode);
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

              {/* Email Notification Status */}
              <div
                className={`mt-3.5 flex items-start gap-2.5 rounded-xl p-3 text-xs leading-relaxed ${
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
                        Notification routed to store owner ({STORE_CONFIG.ORDER_EMAIL}) and CC team.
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
                      <span className="font-semibold">Email backup ready</span>
                      <p className="mt-0.5 text-[11px] opacity-90">
                        Tap &ldquo;Email Order to Store&rdquo; below or send on WhatsApp to confirm delivery.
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

                <a
                  href={orderReceipt.mailtoUrl || buildOrderMailtoUrl(orderReceipt)}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#6B182C]/30 bg-[#FAF8F5] px-5 text-sm font-semibold text-[#6B182C] transition-colors hover:bg-[#F9EFF1]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Email Order to Store</span>
                </a>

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
    </div>
  );
}
