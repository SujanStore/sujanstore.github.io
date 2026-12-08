import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Package,
  QrCode,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { formatNpr, formatPrice } from '../lib/catalog';
import { lookupStoreOrder } from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/order';
import type { OrderStatus, StoreOrderRecord } from '../types';
import { ProductImage } from './ProductImage';

interface OrderTrackerModalProps {
  open: boolean;
  initialOrderId?: string;
  onClose: () => void;
  onOpenProduct?: (code: string) => void;
}

const STEP_ORDER: OrderStatus[] = ['pending', 'confirmed', 'delivered'];

export function OrderTrackerModal({
  open,
  initialOrderId = '',
  onClose,
  onOpenProduct,
}: OrderTrackerModalProps) {
  const [searchCode, setSearchCode] = useState(initialOrderId);
  const [activeOrder, setActiveOrder] = useState<StoreOrderRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    if (initialOrderId && open) {
      setSearchCode(initialOrderId);
      void handleSearch(initialOrderId);
    }
  }, [initialOrderId, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSearch = async (targetId?: string) => {
    const raw = (targetId || searchCode).trim();
    if (!raw) {
      setSearchError('Please enter an order reference number (e.g. SS-1207-9911).');
      return;
    }
    setIsLoading(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const result = await lookupStoreOrder(raw);
      setActiveOrder(result);
      if (!result) {
        setSearchError(`Order "${raw}" was not found in store records. Please check the spelling or contact WhatsApp support.`);
      }
    } catch {
      setSearchError('Unable to connect to order server. Please check your network or try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSearch();
  };

  const getStepState = (stepStatus: OrderStatus, currentStatus: OrderStatus) => {
    if (currentStatus === 'cancelled') return 'cancelled';
    const currentIndex = STEP_ORDER.indexOf(currentStatus);
    const stepIndex = STEP_ORDER.indexOf(stepStatus);
    if (currentIndex >= stepIndex) return 'done';
    return 'upcoming';
  };

  const buildTrackerWhatsAppUrl = (order: StoreOrderRecord) => {
    const msg = [
      `Namaste ${STORE_CONFIG.STORE_NAME},`,
      `I am inquiring about the status of Order ${order.orderId}:`,
      `Customer: ${order.customerName}`,
      `Total: ${formatNpr(order.totalNpr)}`,
      `Delivery Address: ${order.deliveryAddress}`,
    ].join('\n');
    return buildWhatsAppUrl(msg);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#181314]/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Track Order Status"
        className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-[#E6DFD6] bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6DFD6] bg-[#FAF8F5] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F9EFF1] text-[#6B182C]">
              <Package className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#181314]">
                Track Your Order
              </h2>
              <p className="text-xs text-[#61585A]">
                Check real-time Kathmandu delivery &amp; fulfillment status
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tracker"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6DFD6] text-[#181314] hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Search Form */}
          <form onSubmit={onSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#61585A]" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Enter Order Reference (e.g. SS-1207-9911)"
                className="h-11 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] pl-10 pr-3.5 text-sm text-[#181314] placeholder:text-[#61585A] focus:border-[#6B182C] focus:bg-white focus:outline-none uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !searchCode.trim()}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E] disabled:opacity-60 whitespace-nowrap"
            >
              {isLoading ? 'Searching...' : 'Track'}
            </button>
          </form>

          {searchError && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <p>{searchError}</p>
            </div>
          )}

          {/* Active Order Details */}
          {activeOrder && (
            <div className="space-y-5 rounded-2xl border border-[#E6DFD6] bg-[#FAF8F5] p-5">
              {/* Order Reference & Date */}
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6DFD6] pb-3.5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#61585A]">
                    Order Reference
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#181314]">
                    {activeOrder.orderId}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#61585A]">
                    {new Date(activeOrder.createdAtMs).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              {/* Status Stepper */}
              <div className="py-2">
                {activeOrder.status === 'cancelled' ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#B91C1C]/20 bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                    <XCircle className="h-5 w-5 shrink-0" />
                    <div>
                      <span className="font-semibold">Order Cancelled</span>
                      <p className="mt-0.5 text-[11px] opacity-90">
                        This order was cancelled. Message our Kathmandu team on WhatsApp if you wish to re-order.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {/* Step 1: Placed */}
                    <div className="flex flex-col items-center text-center">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1B8A4B] text-white">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <span className="mt-1.5 text-xs font-semibold text-[#181314]">Placed</span>
                      <span className="text-[10px] text-[#61585A]">Order Received</span>
                    </div>

                    {/* Step 2: Confirmed */}
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full ${
                          getStepState('confirmed', activeOrder.status) === 'done'
                            ? 'bg-[#1B8A4B] text-white'
                            : 'bg-[#E6DFD6] text-[#61585A]'
                        }`}
                      >
                        {getStepState('confirmed', activeOrder.status) === 'done' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </div>
                      <span className="mt-1.5 text-xs font-semibold text-[#181314]">Confirmed</span>
                      <span className="text-[10px] text-[#61585A]">Prepared in Chamati</span>
                    </div>

                    {/* Step 3: Delivered */}
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full ${
                          getStepState('delivered', activeOrder.status) === 'done'
                            ? 'bg-[#1B8A4B] text-white'
                            : 'bg-[#E6DFD6] text-[#61585A]'
                        }`}
                      >
                        {getStepState('delivered', activeOrder.status) === 'done' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Truck className="h-4 w-4" />
                        )}
                      </div>
                      <span className="mt-1.5 text-xs font-semibold text-[#181314]">Delivered</span>
                      <span className="text-[10px] text-[#61585A]">Doorstep Delivery</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Delivery & Payment Details */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6DFD6] bg-white p-3.5 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#61585A]">
                    Recipient
                  </span>
                  <p className="font-semibold text-[#181314] mt-0.5">{activeOrder.customerName}</p>
                  <p className="text-[#61585A]">{activeOrder.customerPhone}</p>
                  <p className="text-[#61585A] mt-1">{activeOrder.deliveryAddress}</p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#61585A]">
                    Payment Mode
                  </span>
                  <p className="font-semibold text-[#181314] mt-0.5">
                    {activeOrder.paymentMethod === 'fonepay_qr' || activeOrder.paymentMethod === 'esewa_qr'
                      ? 'Fonepay / eSewa QR'
                      : 'Cash on Delivery (COD)'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border">
                      {activeOrder.paymentStatus === 'paid' ? (
                        <span className="text-[#15803D] bg-[#F0FDF4] border-[#15803D]/20 px-1 py-0.5 rounded">
                          ✓ Prepaid Verified
                        </span>
                      ) : (
                        <span className="text-[#854D0E] bg-[#FEFCE8] border-[#854D0E]/20 px-1 py-0.5 rounded">
                          {activeOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Verification Pending'}
                        </span>
                      )}
                    </div>
                    {(activeOrder.paymentMethod === 'fonepay_qr' || activeOrder.paymentMethod === 'esewa_qr') && (
                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#C4161C] px-2 py-0.5 text-[10px] font-semibold text-white transition-colors hover:bg-[#9E1015]"
                      >
                        <QrCode className="h-3 w-3" />
                        <span>View QR</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Itemized List */}
              <div className="rounded-xl border border-[#E6DFD6] bg-white p-3 text-xs">
                <span className="text-[10px] uppercase font-semibold text-[#61585A] block mb-2">
                  Items ({activeOrder.totalPieces} pcs)
                </span>
                <div className="divide-y divide-[#E6DFD6]">
                  {activeOrder.items.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.image && (
                          <div className="h-10 w-10 shrink-0 rounded-md overflow-hidden bg-[#FAF8F5]">
                            <ProductImage
                              src={item.image}
                              alt={item.name}
                              label={item.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProduct?.(item.code);
                            }}
                            className="font-medium text-[#181314] hover:text-[#6B182C] truncate block text-left"
                          >
                            {item.name}
                          </button>
                          <span className="text-[11px] text-[#61585A]">
                            {item.code} × {item.quantity}
                          </span>
                        </div>
                      </div>
                      <span className="font-semibold text-[#181314] shrink-0 tabular-nums">
                        {item.price > 0 ? formatNpr(item.subtotal) : 'Inquiry'}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2.5 text-sm font-bold text-[#6B182C] tabular-nums">
                    <span>Total Amount</span>
                    <span>{formatNpr(activeOrder.totalNpr)}</span>
                  </div>
                </div>
              </div>

              {/* WhatsApp Support Button */}
              <a
                href={buildTrackerWhatsAppUrl(activeOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1B8A4B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#146C3A]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Contact Kathmandu Boutique on WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {!activeOrder && !hasSearched && (
            <div className="rounded-xl border border-dashed border-[#E6DFD6] bg-[#FAF8F5] p-8 text-center">
              <Package className="mx-auto h-8 w-8 text-[#6B182C]/50" />
              <h4 className="mt-3 font-semibold text-sm text-[#181314]">
                Have an Order Reference?
              </h4>
              <p className="mt-1 text-xs text-[#61585A] max-w-sm mx-auto">
                Enter your order ID (sent via WhatsApp / confirmation email, e.g. SS-1207-9911) above to view real-time fulfillment and delivery progress.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Official Fonepay Merchant Standee Modal */}
      {showQrModal && activeOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Sujan Store Official Fonepay QR Code"
          className="fixed inset-0 z-60 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/75 backdrop-blur-xs"
            onClick={() => setShowQrModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-[#E6DFD6] text-center overflow-hidden">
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
                onClick={() => setShowQrModal(false)}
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
                  {formatNpr(activeOrder.totalNpr)}
                </span>
              </div>
              <p className="text-[10px] text-[#61585A] pt-1 leading-relaxed">
                Scan with any Nepali Mobile Banking app (NIC Asia, Global IME, Nabil, Prabhu, etc.), eSewa, Khalti, or Fonepay.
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
                onClick={() => setShowQrModal(false)}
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
