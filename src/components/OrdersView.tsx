import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  RotateCcw,
  Save,
  XCircle,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { formatNpr, formatPrice } from '../lib/catalog';
import { buildWhatsAppUrl } from '../lib/order';
import type { CustomerDetails, OrderStatus, StoredOrder } from '../types';
import { ProductImage } from './ProductImage';

interface OrdersViewProps {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  orders: StoredOrder[];
  ordersLoading: boolean;
  customer: CustomerDetails;
  onSignInWithGoogle: () => Promise<void>;
  onSignInWithGoogleRedirect?: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveDeliveryDetails: (next: CustomerDetails) => Promise<void>;
  onOpenProduct: (code: string) => void;
  onReorder: (order: StoredOrder) => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onBrowseCollection: () => void;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; textClass: string; Icon: typeof Clock }
> = {
  pending: {
    label: 'Pending Confirmation',
    textClass: 'text-[#8F6A24]',
    Icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    textClass: 'text-[#1B8A4B]',
    Icon: CheckCircle2,
  },
  delivered: {
    label: 'Delivered',
    textClass: 'text-[#146C3A]',
    Icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-[#6B182C]',
    Icon: XCircle,
  },
};

function formatOrderDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

function buildStoredOrderWhatsAppUrl(order: StoredOrder): string {
  const lines = [
    `Namaste ${STORE_CONFIG.STORE_NAME},`,
    `Follow-up on Order ${order.orderId}:`,
    '',
    ...order.items.map(
      (item, i) =>
        `${i + 1}. ${item.name} (${item.code}) × ${item.quantity} — ${
          item.price > 0 ? formatNpr(item.subtotal) : 'Price on Inquiry'
        }`
    ),
    '',
    `Total Pieces: ${order.totalPieces}`,
    `Estimated Total: ${formatNpr(order.totalNpr)}`,
    `Delivery: ${order.customerName} · ${order.customerPhone} · ${order.deliveryAddress}`,
  ];
  return buildWhatsAppUrl(lines.join('\n'));
}

function buildStoredOrderMailtoUrl(order: StoredOrder): string {
  const subject = `Order Inquiry: ${order.orderId} — ${order.customerName}`;
  const to = STORE_CONFIG.ORDER_EMAIL;
  const cc = STORE_CONFIG.ORDER_CC_EMAILS;
  const body = [
    `Namaste New Sujan Store Team,`,
    ``,
    `I am following up regarding Order Reference: ${order.orderId}`,
    `Order Date: ${formatOrderDate(order.createdAtMs)}`,
    `Status: ${order.status}`,
    ``,
    `Delivery To: ${order.customerName} (${order.customerPhone})`,
    `Address: ${order.deliveryAddress}`,
    ``,
    `Order Items:`,
    ...order.items.map(
      (item, i) =>
        `${i + 1}. ${item.name} (${item.code}) × ${item.quantity} — ${
          item.price > 0 ? formatNpr(item.subtotal) : 'Price on Inquiry'
        }`
    ),
    ``,
    `Estimated Total: ${formatNpr(order.totalNpr)}`,
    ``,
    `Store: ${STORE_CONFIG.SITE_BASE_URL}`,
  ].join('\n');

  const queryParts = [
    cc ? `cc=${encodeURIComponent(cc)}` : '',
    `subject=${encodeURIComponent(subject)}`,
    `body=${encodeURIComponent(body)}`,
  ]
    .filter(Boolean)
    .join('&');

  return `mailto:${to}?${queryParts}`;
}

export function OrdersView({
  user,
  authReady,
  isSigningIn,
  orders,
  ordersLoading,
  customer,
  onSignInWithGoogle,
  onSignInWithGoogleRedirect,
  onSignOut,
  onSaveDeliveryDetails,
  onOpenProduct,
  onReorder,
  onCancelOrder,
  onBrowseCollection,
}: OrdersViewProps) {
  const [draft, setDraft] = useState<CustomerDetails>(customer);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Keep draft synced when profile loads
  const [lastSyncedKey, setLastSyncedKey] = useState('');
  const currentKey = `${customer.fullName}|${customer.phone}|${customer.address}|${customer.notes}`;
  if (currentKey !== lastSyncedKey) {
    setLastSyncedKey(currentKey);
    setDraft(customer);
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await onSaveDeliveryDetails(draft);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await onCancelOrder(orderId);
    } finally {
      setCancellingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1000px] px-4 py-16 sm:px-6">
        <div className="h-44 animate-pulse rounded-2xl border border-[#E6DFD6] bg-white" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-[780px] px-4 pb-20 pt-10 sm:px-6">
        <section className="rounded-2xl border border-[#E6DFD6] bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#4B0E1E] p-2.5">
            <img
              src="/sujan_store_logo.png"
              alt="New Sujan Store"
              className="h-full w-full object-contain"
            />
          </div>
          <p className="mt-5 text-xs font-medium tracking-[0.14em] text-[#8F6A24]">
            Shopper Account · New Sujan Store
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#181314]">
            Sign in to View Purchase History
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#61585A]">
            Sign in with your Google account to track every order placed at New Sujan Store,
            reorder ceremonial items in one tap, and sync your saved pieces and Kathmandu delivery
            address across devices.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void onSignInWithGoogle()}
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-xl bg-[#6B182C] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E] disabled:opacity-60 whitespace-nowrap shadow-xs"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            {onSignInWithGoogleRedirect && (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onSignInWithGoogleRedirect()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E6DFD6] bg-white px-4 text-xs font-semibold text-[#61585A] hover:border-[#6B182C]/40 hover:text-[#6B182C] disabled:opacity-60 whitespace-nowrap"
                title="Use full-page redirect if your browser blocks sign-in popups"
              >
                <span>Full-Page Redirect</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBrowseCollection}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-5 text-sm font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C] whitespace-nowrap"
            >
              Continue as Guest
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-[#E6DFD6] pt-5 text-xs text-[#61585A]">
            <span>Synced Wishlist</span>
            <span aria-hidden="true">·</span>
            <span>Full Order Archive</span>
            <span aria-hidden="true">·</span>
            <span>One-Tap Reorder</span>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-24 pt-8 sm:px-6">
      {/* Account Summary Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6DFD6] bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Shopper avatar'}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full border border-[#E6DFD6] object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#4B0E1E] font-display text-lg font-semibold text-[#E6C97E]">
              {(user.displayName || user.email || 'S').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-semibold text-[#181314]">
              {user.displayName || 'Shopper Account'}
            </h1>
            <p className="truncate text-xs text-[#61585A]">
              {user.email} · <span className="tabular-nums">{orders.length}</span>{' '}
              {orders.length === 1 ? 'order' : 'orders'} recorded
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-4 text-xs font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C] whitespace-nowrap shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left 8 cols: Product Purchase History */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-baseline justify-between border-b border-[#E6DFD6] pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#181314]">
              Purchase History
            </h2>
            <span className="text-xs text-[#61585A] tabular-nums">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {ordersLoading ? (
            <div className="space-y-4">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="h-44 animate-pulse rounded-2xl border border-[#E6DFD6] bg-white"
                />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-[#E6DFD6] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F9EFF1] text-[#6B182C]">
                <Package className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[#181314]">
                No purchases yet
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#61585A]">
                Orders you place while signed in will appear here with full item snapshots,
                status updates, and one-tap reorder.
              </p>
              <button
                type="button"
                onClick={onBrowseCollection}
                className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((order) => {
                const statusInfo = STATUS_META[order.status] ?? STATUS_META.pending;
                const StatusIcon = statusInfo.Icon;
                return (
                  <article
                    key={order.orderId}
                    className="rounded-2xl border border-[#E6DFD6] bg-white p-5 sm:p-6"
                  >
                    {/* Order Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6DFD6] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h3 className="text-base font-semibold text-[#181314] tabular-nums">
                            Order {order.orderId}
                          </h3>
                          <span aria-hidden="true" className="text-[#D4C7B8]">
                            ·
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${statusInfo.textClass}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{statusInfo.label}</span>
                          </span>
                          <span aria-hidden="true" className="text-[#D4C7B8]">
                            ·
                          </span>
                          <span className="rounded bg-[#FAF8F5] border border-[#E6DFD6] px-2 py-0.5 text-[11px] font-medium text-[#181314]">
                            {order.paymentMethod === 'fonepay_qr' || order.paymentMethod === 'esewa_qr'
                              ? '📱 Fonepay QR'
                              : '💵 Cash on Delivery'}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              order.paymentStatus === 'paid'
                                ? 'bg-[#ECFDF5] text-[#047857]'
                                : 'bg-[#FFFBEB] text-[#B45309]'
                            }`}
                          >
                            {order.paymentStatus === 'paid' ? '✓ Paid' : 'Unpaid'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#61585A] tabular-nums">
                          {formatOrderDate(order.createdAtMs)} · {order.totalPieces}{' '}
                          {order.totalPieces === 1 ? 'piece' : 'pieces'} · {order.deliveryAddress}
                        </p>
                      </div>

                      <p className="text-lg font-bold text-[#6B182C] tabular-nums">
                        {formatNpr(order.totalNpr)}
                      </p>
                    </div>

                    {/* Purchased Products */}
                    <div className="divide-y divide-[#EFEAE2] py-2">
                      {order.items.map((item) => (
                        <div
                          key={`${order.orderId}-${item.code}`}
                          className="flex items-center gap-3.5 py-3"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenProduct(item.code)}
                            className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#F3EFE8]"
                          >
                            <ProductImage
                              src={item.image}
                              alt={item.name}
                              label={item.name}
                              className="h-full w-full"
                            />
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onOpenProduct(item.code)}
                              className="line-clamp-1 text-left text-sm font-semibold text-[#181314] hover:text-[#6B182C]"
                            >
                              {item.name}
                            </button>
                            <p className="text-xs text-[#61585A] tabular-nums">
                              {item.code}
                              {item.nepaliName ? ` · ${item.nepaliName}` : ''} ·{' '}
                              {formatPrice(item.price)} × {item.quantity}
                            </p>
                          </div>

                          <span className="shrink-0 text-sm font-semibold text-[#181314] tabular-nums">
                            {item.price > 0 ? formatNpr(item.subtotal) : 'Inquiry'}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Order Actions */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E6DFD6] pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onReorder(order)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6B182C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#4D0F1E] whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reorder Items</span>
                        </button>

                        <a
                          href={buildStoredOrderWhatsAppUrl(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1B8A4B]/30 bg-[#F2FAF5] px-3.5 text-xs font-semibold text-[#146C3A] transition-colors hover:bg-[#E4F4EA] whitespace-nowrap"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>

                        <a
                          href={buildStoredOrderMailtoUrl(order)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#6B182C]/30 bg-[#FAF8F5] px-3.5 text-xs font-semibold text-[#6B182C] transition-colors hover:bg-[#F9EFF1] whitespace-nowrap"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Email Store</span>
                        </a>
                      </div>

                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={cancellingId === order.orderId}
                          onClick={() => void handleCancel(order.orderId)}
                          className="inline-flex h-10 items-center px-2 text-xs font-medium text-[#61585A] transition-colors hover:text-[#6B182C] disabled:opacity-60"
                        >
                          {cancellingId === order.orderId ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 4 cols: Saved Delivery Profile */}
        <section className="rounded-2xl border border-[#E6DFD6] bg-white p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-4">
          <h2 className="font-display text-xl font-semibold text-[#181314]">
            Saved Delivery Details
          </h2>
          <p className="mt-1 text-xs text-[#61585A]">
            Pre-fills automatically whenever you check out.
          </p>

          <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-[#181314]">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={120}
                value={draft.fullName}
                onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
                placeholder="Your full name"
                className="mt-1 h-10 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-xs font-semibold text-[#181314]">
                Phone / WhatsApp
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={40}
                value={draft.phone}
                onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="98XXXXXXXX"
                className="mt-1 h-10 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-address"
                className="block text-xs font-semibold text-[#181314]"
              >
                Delivery Address
              </label>
              <input
                id="profile-address"
                type="text"
                maxLength={300}
                value={draft.address}
                onChange={(e) => setDraft((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="Tole, Area, Kathmandu"
                className="mt-1 h-10 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profile-notes" className="block text-xs font-semibold text-[#181314]">
                Default Notes
              </label>
              <textarea
                id="profile-notes"
                rows={2}
                maxLength={500}
                value={draft.notes}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Preferred delivery window or landmark"
                className="mt-1 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 py-2 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E] disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{isSavingProfile ? 'Saving...' : 'Save Delivery Details'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
