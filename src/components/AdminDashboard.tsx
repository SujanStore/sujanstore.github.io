import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { formatNpr, formatPrice } from '../lib/catalog';
import { type Language, TRANSLATIONS } from '../lib/i18n';
import { buildWhatsAppUrl } from '../lib/order';
import type { OrderStatus, StoredOrder } from '../types';
import { ProductImage } from './ProductImage';

interface AdminDashboardProps {
  user: User | null;
  orders: StoredOrder[];
  ordersLoading: boolean;
  locale: Language;
  onUpdateOrderStatus: (
    userId: string,
    orderId: string,
    newStatus: OrderStatus
  ) => Promise<void>;
  onOpenProduct: (code: string) => void;
  onRefreshOrders: () => void;
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; neLabel: string; bg: string; text: string; icon: typeof Clock }
> = {
  pending: {
    label: 'Pending Confirmation',
    neLabel: 'स्वीकृत हुन बाँकी',
    bg: 'bg-[#FFFBEB]',
    text: 'text-[#B45309]',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    neLabel: 'स्वीकृत भयो',
    bg: 'bg-[#ECFDF5]',
    text: 'text-[#047857]',
    icon: CheckCircle2,
  },
  delivered: {
    label: 'Delivered',
    neLabel: 'डेलिभर भयो',
    bg: 'bg-[#F0FDF4]',
    text: 'text-[#15803D]',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    neLabel: 'रद्द भयो',
    bg: 'bg-[#FEF2F2]',
    text: 'text-[#B91C1C]',
    icon: XCircle,
  },
};

function formatAdminDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function AdminDashboard({
  user,
  orders,
  ordersLoading,
  locale,
  onUpdateOrderStatus,
  onOpenProduct,
  onRefreshOrders,
}: AdminDashboardProps) {
  const t = TRANSLATIONS[locale];
  const [activeFilter, setActiveFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // KPIs
  const stats = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let delivered = 0;
    let cancelled = 0;
    let revenue = 0;

    for (const o of orders) {
      if (o.status === 'pending') pending++;
      else if (o.status === 'confirmed') confirmed++;
      else if (o.status === 'delivered') delivered++;
      else if (o.status === 'cancelled') cancelled++;

      if (o.status !== 'cancelled') {
        revenue += o.totalNpr;
      }
    }

    return {
      total: orders.length,
      pending,
      confirmed,
      delivered,
      cancelled,
      revenue,
    };
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (activeFilter !== 'all' && o.status !== activeFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q)
      );
    });
  }, [orders, activeFilter, searchQuery]);

  const handleStatusChange = async (
    order: StoredOrder,
    newStatus: OrderStatus
  ) => {
    if (!order.userId) return;
    setUpdatingId(order.orderId);
    try {
      await onUpdateOrderStatus(order.userId, order.orderId, newStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const getWhatsAppChatUrl = (order: StoredOrder, nextStatus?: string) => {
    const cleanPhone = order.customerPhone.replace(/\D/g, '');
    const internationalPhone = cleanPhone.startsWith('977')
      ? cleanPhone
      : `977${cleanPhone.replace(/^0+/, '')}`;

    let statusMsg = '';
    if (nextStatus === 'confirmed') {
      statusMsg = `Your order ${order.orderId} (${order.totalPieces} pieces, ${formatNpr(order.totalNpr)}) has been confirmed and scheduled for delivery in Kathmandu.`;
    } else if (nextStatus === 'delivered') {
      statusMsg = `Your order ${order.orderId} has been successfully delivered. Thank you for choosing New Sujan Store for your auspicious celebration!`;
    } else {
      statusMsg = `Regarding your New Sujan Store order ${order.orderId} (${formatNpr(order.totalNpr)}):`;
    }

    const message = `Namaste ${order.customerName},\n${statusMsg}\n\nDelivery Address: ${order.deliveryAddress}\nStore: ${STORE_CONFIG.SITE_BASE_URL}`;
    return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 sm:px-6">
      {/* Admin Verification Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#C9A24D]/40 bg-[#4B0E1E] p-6 text-white sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#E6C97E]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-white">
                {t.adminTitle}
              </h1>
              <span className="rounded bg-[#E6C97E]/20 px-2 py-0.5 text-[11px] font-semibold text-[#E6C97E]">
                Official Store Manager
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/75">
              Signed in as <span className="font-semibold text-white">{user?.email}</span> · Real-time customer order management
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefreshOrders}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
          <span>{locale === 'ne' ? 'ताजा गर्नुहोस्' : 'Refresh Feed'}</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
        <div className="rounded-xl border border-[#E6DFD6] bg-white p-4">
          <p className="text-xs font-medium text-[#61585A]">{t.totalOrders}</p>
          <p className="mt-2 text-2xl font-bold text-[#181314] tabular-nums">
            {stats.total}
          </p>
        </div>

        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
          <p className="text-xs font-semibold text-[#B45309]">{t.pendingOrders}</p>
          <p className="mt-2 text-2xl font-bold text-[#B45309] tabular-nums">
            {stats.pending}
          </p>
        </div>

        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
          <p className="text-xs font-semibold text-[#047857]">{t.confirmedOrders}</p>
          <p className="mt-2 text-2xl font-bold text-[#047857] tabular-nums">
            {stats.confirmed}
          </p>
        </div>

        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <p className="text-xs font-semibold text-[#15803D]">{t.deliveredOrders}</p>
          <p className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
            {stats.delivered}
          </p>
        </div>

        <div className="col-span-2 rounded-xl border border-[#E6DFD6] bg-white p-4 sm:col-span-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#61585A]">{t.totalRevenue}</p>
            <TrendingUp className="h-4 w-4 text-[#1B8A4B]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold text-[#6B182C] tabular-nums">
            {formatNpr(stats.revenue)}
          </p>
        </div>
      </section>

      {/* Search & Status Filter Bar */}
      <section className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61585A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              locale === 'ne'
                ? 'ग्राहकको नाम, फोन, वा अर्डर ID खोज्नुहोस्...'
                : 'Search customer name, phone, or Order ID...'
            }
            className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-white pl-10 pr-4 text-xs text-[#181314] focus:border-[#6B182C] focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['all', 'pending', 'confirmed', 'delivered', 'cancelled'] as const).map(
            (status) => {
              const isActive = activeFilter === status;
              const count =
                status === 'all'
                  ? stats.total
                  : status === 'pending'
                    ? stats.pending
                    : status === 'confirmed'
                      ? stats.confirmed
                      : status === 'delivered'
                        ? stats.delivered
                        : stats.cancelled;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setActiveFilter(status)}
                  className={`h-9 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                    isActive
                      ? 'bg-[#6B182C] text-white'
                      : 'border border-[#E6DFD6] bg-white text-[#61585A] hover:text-[#181314]'
                  }`}
                >
                  {status === 'all'
                    ? locale === 'ne'
                      ? `सबै (${count})`
                      : `All (${count})`
                    : `${STATUS_CONFIG[status].label} (${count})`}
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* Orders List */}
      <div className="mt-6 space-y-4">
        {ordersLoading && orders.length === 0 ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-[#E6DFD6] bg-white"
              />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#E6DFD6] bg-white px-6 py-16 text-center">
            <Package className="mx-auto h-10 w-10 text-[#D4C7B8]" />
            <h3 className="mt-3 font-display text-lg font-semibold text-[#181314]">
              {locale === 'ne' ? 'कुनै अर्डर भेटिएन' : 'No matching orders'}
            </h3>
            <p className="mt-1 text-xs text-[#61585A]">
              {locale === 'ne'
                ? 'नयाँ ग्राहक अर्डर आउँदा यहाँ तुरुन्त देखा पर्नेछ।'
                : 'Customer orders placed through the store will update here automatically.'}
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const statusConfig = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
            const StatusIcon = statusConfig.icon;
            const isUpdating = updatingId === order.orderId;

            return (
              <article
                key={order.orderId}
                className="rounded-2xl border border-[#E6DFD6] bg-white p-5 sm:p-6 shadow-xs"
              >
                {/* Order Top Bar */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFEAE2] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-[#181314]">
                        {order.orderId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold ${statusConfig.bg} ${statusConfig.text}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {locale === 'ne'
                            ? statusConfig.neLabel
                            : statusConfig.label}
                        </span>
                      </span>
                      <span className="rounded bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#61585A] uppercase">
                        via {order.channel}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-[#61585A]">
                      {formatAdminDate(order.createdAtMs)} · Recipient:{' '}
                      <strong className="text-[#181314]">{order.customerName}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold text-[#6B182C] tabular-nums">
                      {formatNpr(order.totalNpr)}
                    </p>
                    <p className="text-xs text-[#61585A] tabular-nums">
                      {order.totalPieces} {order.totalPieces === 1 ? 'piece' : 'pieces'}
                    </p>
                  </div>
                </div>

                {/* Customer Details & Actions Strip */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2 rounded-xl bg-[#FAF8F5] p-3.5 text-xs">
                  <div>
                    <span className="font-semibold text-[#61585A]">Delivery Address:</span>
                    <p className="mt-0.5 text-[#181314] font-medium">{order.deliveryAddress}</p>
                    {order.notes && (
                      <p className="mt-1 text-[#8F6A24]">
                        <strong>Notes:</strong> {order.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:items-end justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-xs font-semibold text-[#181314] hover:text-[#6B182C]"
                      >
                        <Phone className="h-3 w-3" />
                        <span>{order.customerPhone}</span>
                      </a>

                      <a
                        href={getWhatsAppChatUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1B8A4B] px-2.5 text-xs font-semibold text-white hover:bg-[#146C3A]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp Customer</span>
                      </a>
                    </div>

                    <span className="text-[11px] text-[#61585A]">
                      User ID: {order.userId.slice(0, 12)}...
                    </span>
                  </div>
                </div>

                {/* Line Items Grid */}
                <div className="mt-4 divide-y divide-[#EFEAE2]">
                  {order.items.map((item) => (
                    <div
                      key={`${order.orderId}-${item.code}`}
                      className="flex items-center gap-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProduct(item.code)}
                        className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F3EFE8]"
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
                          className="truncate text-left text-xs font-semibold text-[#181314] hover:text-[#6B182C]"
                        >
                          {item.name}
                        </button>
                        <p className="text-[11px] text-[#61585A]">
                          {item.code} {item.nepaliName ? `· ${item.nepaliName}` : ''}
                        </p>
                      </div>

                      <div className="text-right text-xs shrink-0 tabular-nums">
                        <span className="text-[#61585A]">
                          {formatPrice(item.price)} × {item.quantity} ={' '}
                        </span>
                        <strong className="text-[#181314] font-semibold">
                          {formatNpr(item.subtotal)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Status Updater Buttons */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE2] pt-3.5">
                  <span className="text-xs font-semibold text-[#61585A]">
                    {locale === 'ne' ? 'अर्डर स्थिति बदल्नुहोस्:' : 'Update Lifecycle Status:'}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status !== 'confirmed' && order.status !== 'delivered' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusChange(order, 'confirmed')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1B8A4B]/30 bg-[#F2FAF5] px-3 text-xs font-semibold text-[#146C3A] hover:bg-[#E4F4EA] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t.confirmStatus}</span>
                      </button>
                    )}

                    {order.status !== 'delivered' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusChange(order, 'delivered')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#15803D] px-3 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t.markDelivered}</span>
                      </button>
                    )}

                    {order.status !== 'cancelled' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusChange(order, 'cancelled')}
                        className="inline-flex h-9 items-center px-2.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
