import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Receipt,
  RefreshCw,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { type FormEvent, Suspense, lazy, useMemo, useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { formatNpr, formatPrice } from '../lib/catalog';
import { SUPER_ADMIN_EMAIL } from '../lib/firebase';
import { type Language, TRANSLATIONS } from '../lib/i18n';
import type {
  AdminMember,
  AdminRole,
  OrderStatus,
  PaymentStatus,
  Product,
  StoredOrder,
} from '../types';
import { ProductImage } from './ProductImage';

const AdminInventoryTab = lazy(() =>
  import('./admin/AdminInventoryTab').then((m) => ({
    default: m.AdminInventoryTab,
  }))
);
const AdminSalesTab = lazy(() =>
  import('./admin/AdminSalesTab').then((m) => ({
    default: m.AdminSalesTab,
  }))
);
const AdminReportsTab = lazy(() =>
  import('./admin/AdminReportsTab').then((m) => ({
    default: m.AdminReportsTab,
  }))
);
const AdminTikTokTab = lazy(() =>
  import('./admin/AdminTikTokTab').then((m) => ({
    default: m.AdminTikTokTab,
  }))
);

interface AdminDashboardProps {
  user: User | null;
  products?: Product[];
  orders: StoredOrder[];
  ordersLoading: boolean;
  admins: AdminMember[];
  adminsLoading: boolean;
  locale: Language;
  onUpdateOrderStatus: (
    userId: string,
    orderId: string,
    newStatus: OrderStatus
  ) => Promise<void>;
  onUpdatePaymentStatus?: (
    userId: string,
    orderId: string,
    paymentStatus: PaymentStatus
  ) => Promise<void>;
  onAddAdmin: (params: { email: string; name: string; role: AdminRole }) => Promise<void>;
  onRemoveAdmin: (adminId: string, email: string) => Promise<void>;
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

const ROLE_CONFIG: Record<
  AdminRole,
  { label: string; neLabel: string; desc: string; badgeBg: string; badgeText: string }
> = {
  admin: {
    label: 'Full Administrator',
    neLabel: 'पूर्ण व्यवस्थापक (Admin)',
    desc: 'Can manage customer orders, update delivery status, and invite other store admins.',
    badgeBg: 'bg-[#F9EFF1]',
    badgeText: 'text-[#6B182C]',
  },
  manager: {
    label: 'Store Manager',
    neLabel: 'स्टोर प्रबन्धक (Manager)',
    desc: 'Can view customer orders and update delivery lifecycle status.',
    badgeBg: 'bg-[#ECFDF5]',
    badgeText: 'text-[#047857]',
  },
  staff: {
    label: 'Fulfillment Staff',
    neLabel: 'सञ्चालन सहयोगी (Staff)',
    desc: 'Can view customer order details and phone numbers for packaging and delivery.',
    badgeBg: 'bg-[#EFF6FF]',
    badgeText: 'text-[#1D4ED8]',
  },
};

function formatAdminDate(msOrIso: number | string): string {
  try {
    const d = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(msOrIso);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '';
  }
}

export function AdminDashboard({
  user,
  products,
  orders,
  ordersLoading,
  admins,
  adminsLoading,
  locale,
  onUpdateOrderStatus,
  onUpdatePaymentStatus,
  onAddAdmin,
  onRemoveAdmin,
  onOpenProduct,
  onRefreshOrders,
}: AdminDashboardProps) {
  const t = TRANSLATIONS[locale];
  const [activeTab, setActiveTab] = useState<
    'orders' | 'inventory' | 'sales' | 'reports' | 'tiktok' | 'admins'
  >(() => {
    try {
      const adm = new URLSearchParams(window.location.search).get('admin');
      if (adm === 'tiktok') return 'tiktok';
    } catch {}
    return 'orders';
  });

  // Orders Filter & State
  const [activeFilter, setActiveFilter] = useState<'all' | OrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cod' | 'qr' | 'paid' | 'unpaid'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Add Admin Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [draftEmail, setDraftEmail] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftRole, setDraftRole] = useState<AdminRole>('admin');
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [addAdminError, setAddAdminError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Orders KPIs
  const stats = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let delivered = 0;
    let cancelled = 0;
    let revenue = 0;
    let codOrders = 0;
    let qrOrders = 0;
    let paidOrders = 0;
    let paidRevenue = 0;
    let codReceivable = 0;

    for (const o of orders) {
      if (o.status === 'pending') pending++;
      else if (o.status === 'confirmed') confirmed++;
      else if (o.status === 'delivered') delivered++;
      else if (o.status === 'cancelled') cancelled++;

      if (o.paymentMethod === 'fonepay_qr' || o.paymentMethod === 'esewa_qr') {
        qrOrders++;
      } else {
        codOrders++;
      }

      if (o.paymentStatus === 'paid') {
        paidOrders++;
        paidRevenue += o.totalNpr;
      } else if (o.status !== 'cancelled') {
        codReceivable += o.totalNpr;
      }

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
      codOrders,
      qrOrders,
      paidOrders,
      paidRevenue,
      codReceivable,
    };
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (activeFilter !== 'all' && o.status !== activeFilter) return false;
      if (paymentFilter === 'cod' && o.paymentMethod !== 'cod') return false;
      if (
        paymentFilter === 'qr' &&
        o.paymentMethod !== 'fonepay_qr' &&
        o.paymentMethod !== 'esewa_qr'
      )
        return false;
      if (paymentFilter === 'paid' && o.paymentStatus !== 'paid') return false;
      if (paymentFilter === 'unpaid' && o.paymentStatus === 'paid') return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q) ||
        (o.paymentTxnId && o.paymentTxnId.toLowerCase().includes(q))
      );
    });
  }, [orders, activeFilter, paymentFilter, searchQuery]);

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

  const handlePaymentToggle = async (order: StoredOrder) => {
    const nextPaymentStatus: PaymentStatus =
      order.paymentStatus === 'paid' ? 'pending' : 'paid';
    setUpdatingId(order.orderId);
    try {
      if (onUpdatePaymentStatus) {
        await onUpdatePaymentStatus(order.userId || 'guest', order.orderId, nextPaymentStatus);
      }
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

  const handleAddAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = draftEmail.trim().toLowerCase();
    const cleanName = draftName.trim();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setAddAdminError(
        locale === 'ne'
          ? 'कृपया मान्य इमेल ठेगाना लेख्नुहोस्।'
          : 'Please enter a valid Google email address.'
      );
      return;
    }

    if (!cleanName) {
      setAddAdminError(
        locale === 'ne'
          ? 'कृपया व्यवस्थापकको पूरा नाम लेख्नुहोस्।'
          : 'Please enter the admin member full name.'
      );
      return;
    }

    setIsAddingAdmin(true);
    setAddAdminError(null);
    try {
      await onAddAdmin({
        email: cleanEmail,
        name: cleanName,
        role: draftRole,
      });
      setAddModalOpen(false);
      setDraftEmail('');
      setDraftName('');
      setDraftRole('admin');
    } catch (err) {
      setAddAdminError(
        err instanceof Error ? err.message : 'Failed to add administrator.'
      );
    } finally {
      setIsAddingAdmin(false);
    }
  };

  const handleRemoveAdminClick = async (member: AdminMember) => {
    if (member.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      alert('The primary store founder cannot be removed.');
      return;
    }

    const confirmMsg =
      locale === 'ne'
        ? `के तपाईं साँच्चै ${member.name} (${member.email}) को व्यवस्थापक पहुँच हटाउन चाहनुहुन्छ?`
        : `Are you sure you want to remove administrator privileges for ${member.name} (${member.email})?`;

    if (!window.confirm(confirmMsg)) return;

    setRemovingId(member.adminId);
    try {
      await onRemoveAdmin(member.adminId, member.email);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="admin-dashboard-root mx-auto max-w-[1440px] px-4 pb-24 pt-8 sm:px-6">
      {/* Admin Verification Header */}
      <div className="admin-no-print flex flex-col justify-between gap-4 rounded-2xl border border-[#C9A24D]/40 bg-[#4B0E1E] p-6 text-white sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#E6C97E]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-white">
                {t.adminTitle}
              </h1>
              <span className="rounded bg-[#E6C97E]/20 px-2 py-0.5 text-[11px] font-semibold text-[#E6C97E]">
                Official Store Manager
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/75">
              Signed in as <span className="font-semibold text-white">{user?.email}</span> · Multi-admin ceremonial operations
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E6C97E] px-4 text-xs font-semibold text-[#4B0E1E] transition-colors hover:bg-[#F4DFB0] whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{locale === 'ne' ? '+ नयाँ व्यवस्थापक थप्नुहोस्' : '+ Add Store Admin'}</span>
          </button>

          <button
            type="button"
            onClick={onRefreshOrders}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white/15 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            title="Refresh order records"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">
              {locale === 'ne' ? 'ताजा गर्नुहोस्' : 'Refresh Feed'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Admin Section Tabs */}
      <div className="admin-no-print no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto border-b border-[#E6DFD6] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'orders'
              ? 'bg-[#6B182C] text-white shadow-xs'
              : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:text-[#181314]'
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          <span>
            {locale === 'ne' ? 'ग्राहकका अर्डरहरू' : 'Customer Orders'} ({orders.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'inventory'
              ? 'bg-[#6B182C] text-white shadow-xs'
              : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:text-[#181314]'
          }`}
        >
          <Boxes className="h-3.5 w-3.5" />
          <span>{locale === 'ne' ? 'स्टक / इन्भेन्टरी' : 'Inventory'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sales')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'sales'
              ? 'bg-[#6B182C] text-white shadow-xs'
              : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:text-[#181314]'
          }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>{locale === 'ne' ? 'बिक्री र बिल' : 'Sales & Bill'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'reports'
              ? 'bg-[#6B182C] text-white shadow-xs'
              : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:text-[#181314]'
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          <span>{locale === 'ne' ? 'ट्रायल ब्यालेन्स र JV' : 'Trial Balance & JV'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tiktok')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'tiktok'
              ? 'bg-[#6B182C] text-white shadow-xs'
              : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:text-[#181314]'
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          <span>{locale === 'ne' ? 'TikTok प्रकाशक' : 'TikTok Publisher'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('admins')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'admins'
              ? 'bg-[#6B182C] text-white shadow-xs'
              : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:text-[#181314]'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>
            {locale === 'ne' ? 'व्यवस्थापक टोली' : 'Admin Team'} ({admins.length})
          </span>
        </button>
      </div>

      {/* VIEW: INVENTORY MANAGEMENT (Sheet1) */}
      {activeTab === 'inventory' ? (
        <Suspense
          fallback={
            <div className="mt-8 rounded-2xl border border-[#E6DFD6] bg-white p-12 text-center text-xs text-[#61585A]">
              Loading Inventory Manager...
            </div>
          }
        >
          <AdminInventoryTab />
        </Suspense>
      ) : activeTab === 'sales' ? (
        <Suspense
          fallback={
            <div className="mt-8 rounded-2xl border border-[#E6DFD6] bg-white p-12 text-center text-xs text-[#61585A]">
              Loading Sales &amp; A4 Bill Printer...
            </div>
          }
        >
          <AdminSalesTab />
        </Suspense>
      ) : activeTab === 'reports' ? (
        <Suspense
          fallback={
            <div className="mt-8 rounded-2xl border border-[#E6DFD6] bg-white p-12 text-center text-xs text-[#61585A]">
              Loading Trial Balance &amp; Journal Vouchers...
            </div>
          }
        >
          <AdminReportsTab />
        </Suspense>
      ) : activeTab === 'tiktok' ? (
        <Suspense
          fallback={
            <div className="mt-8 rounded-2xl border border-[#E6DFD6] bg-white p-12 text-center text-xs text-[#61585A]">
              Loading TikTok Content Publisher...
            </div>
          }
        >
          <AdminTikTokTab
            products={products}
            locale={locale}
            onOpenProduct={onOpenProduct}
          />
        </Suspense>
      ) : activeTab === 'admins' ? (
        <section aria-label="Admin Team Management" className="mt-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E6DFD6] bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#181314]">
                {locale === 'ne' ? 'व्यवस्थापक टोली तथा पहुँच' : 'Store Administrators & Team Access'}
              </h2>
              <p className="mt-1 text-xs text-[#61585A]">
                {locale === 'ne'
                  ? 'यहाँ थपिएका व्यवस्थापकहरूले आफ्नो Google खाताबाट लगइन गरी ग्राहकका अर्डरहरू हेर्न र डेलिभरी स्थिति अद्यावधिक गर्न सक्नेछन्।'
                  : 'Administrators listed here can sign in with their Google account to review orders, coordinate customer deliveries, and manage the boutique.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#4D0F1E] whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{locale === 'ne' ? 'व्यवस्थापक थप्नुहोस्' : 'Add New Admin'}</span>
            </button>
          </div>

          {/* Admin Roster Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {adminsLoading && admins.length === 0 ? (
              [1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-2xl border border-[#E6DFD6] bg-white"
                />
              ))
            ) : (
              admins.map((member) => {
                const isSuper =
                  member.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
                const roleConfig = ROLE_CONFIG[member.role] ?? ROLE_CONFIG.admin;
                const isCurrentShopper =
                  user?.email?.toLowerCase() === member.email.toLowerCase();
                const isRemoving = removingId === member.adminId;

                return (
                  <article
                    key={member.adminId}
                    className="flex flex-col justify-between rounded-2xl border border-[#E6DFD6] bg-white p-5 shadow-xs transition-all hover:border-[#D4C7B8]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF8F5] text-[#6B182C] border border-[#E6DFD6]">
                            <UserCheck className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-semibold text-[#181314] text-sm">
                                {member.name}
                              </h3>
                              {isCurrentShopper && (
                                <span className="rounded bg-[#EFEAE2] px-1.5 py-0.2 text-[10px] font-semibold text-[#61585A]">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#61585A] truncate">{member.email}</p>
                          </div>
                        </div>

                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${roleConfig.badgeBg} ${roleConfig.badgeText}`}
                        >
                          {locale === 'ne' ? roleConfig.neLabel : roleConfig.label}
                        </span>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-[#61585A]">
                        {roleConfig.desc}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE2] pt-3 text-[11px] text-[#61585A]">
                      <span>
                        Added {formatAdminDate(member.addedAt)}
                      </span>

                      {isSuper ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F6A24]">
                          <ShieldCheck className="h-3 w-3" />
                          <span>Founder</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() => void handleRemoveAdminClick(member)}
                          className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>{isRemoving ? 'Removing...' : 'Remove'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      ) : (
        /* VIEW: ORDERS MANAGEMENT (Default) */
        <>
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

          {/* Payment Method & Status Filter Strip */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3.5 py-2 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#61585A] mr-1">
              Payment:
            </span>
            {[
              { key: 'all', label: `All Payments (${stats.total})` },
              { key: 'cod', label: `💵 COD (${stats.codOrders})` },
              { key: 'qr', label: `📱 Fonepay/QR (${stats.qrOrders})` },
              { key: 'paid', label: `✓ Paid (${stats.paidOrders})` },
              { key: 'unpaid', label: `⏳ Unpaid (${stats.total - stats.paidOrders})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPaymentFilter(tab.key as any)}
                className={`h-7 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  paymentFilter === tab.key
                    ? 'bg-[#181314] text-white'
                    : 'bg-[#FAF8F5] text-[#61585A] hover:bg-[#EFEAE2] hover:text-[#181314]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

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
                          {/* Payment Method Badge */}
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#E6DFD6] bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-semibold text-[#181314]">
                            {order.paymentMethod === 'fonepay_qr' || order.paymentMethod === 'esewa_qr'
                              ? '📱 Fonepay/eSewa QR'
                              : '💵 Cash on Delivery'}
                          </span>

                          {/* Payment Status Badge & One-Click Toggle Action */}
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider border ${
                                order.paymentStatus === 'paid'
                                  ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                                  : order.paymentMethod === 'fonepay_qr' || order.paymentMethod === 'esewa_qr'
                                    ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                                    : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                              }`}
                            >
                              {order.paymentStatus === 'paid'
                                ? '✓ PAID'
                                : order.paymentMethod === 'fonepay_qr' || order.paymentMethod === 'esewa_qr'
                                  ? '⏳ QR UNVERIFIED'
                                  : '💵 COD UNCOLLECTED'}
                            </span>

                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handlePaymentToggle(order)}
                              title="Click to toggle payment status"
                              className="inline-flex h-6 items-center gap-1 rounded border border-[#E6DFD6] bg-white px-2 text-[10px] font-semibold text-[#181314] transition-colors hover:border-[#6B182C] hover:text-[#6B182C] disabled:opacity-50"
                            >
                              {order.paymentStatus === 'paid' ? 'Mark Unpaid' : '✓ Mark Paid'}
                            </button>
                          </div>
                        </div>

                        <p className="mt-1.5 text-xs text-[#61585A]">
                          {formatAdminDate(order.createdAtMs)} · Recipient:{' '}
                          <strong className="text-[#181314]">{order.customerName}</strong>
                          {order.paymentTxnId && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#6B182C] border border-[#E6DFD6]">
                              Txn: {order.paymentTxnId}
                            </span>
                          )}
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
        </>
      )}

      {/* Add Administrator Modal (backdrop intentionally does NOT close on outside click) */}
      {addModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="admin-no-print fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/55 backdrop-blur-xs"
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD6] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F9EFF1] text-[#6B182C]">
                  <UserPlus className="h-4 w-4" />
                </div>
                <h2 className="font-display text-lg font-semibold text-[#181314]">
                  {locale === 'ne' ? 'नयाँ व्यवस्थापक थप्नुहोस्' : 'Add Store Administrator'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#61585A] hover:bg-[#FAF8F5] hover:text-[#181314]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddAdminSubmit(e)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  {locale === 'ne' ? 'गुगल इमेल ठेगाना *' : 'Google Email Address *'}
                </label>
                <p className="mt-0.5 text-[11px] text-[#61585A]">
                  {locale === 'ne'
                    ? 'उक्त व्यक्तिले यस इमेलबाट Google साइन-इन गर्दा व्यवस्थापक सुविधा पाउनेछ।'
                    : 'The person must sign in to New Sujan Store with this Google account.'}
                </p>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#61585A]" />
                  <input
                    type="email"
                    required
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    placeholder="e.g. partner@gmail.com"
                    className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] pl-9 pr-3 text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  {locale === 'ne' ? 'व्यवस्थापकको पूरा नाम *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g. Sujan Sthapit"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  {locale === 'ne' ? 'भूमिका तथा अधिकार *' : 'Administrative Role *'}
                </label>
                <select
                  value={draftRole}
                  onChange={(e) => setDraftRole(e.target.value as AdminRole)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                >
                  <option value="admin">Administrator (Orders, Delivery Status & Manage Admins)</option>
                  <option value="manager">Manager (View Orders & Confirm/Deliver Status)</option>
                  <option value="staff">Staff (Fulfillment & Order Review)</option>
                </select>
              </div>

              {addAdminError && (
                <div className="flex items-start gap-2 rounded-xl bg-[#F9EFF1] p-3 text-xs text-[#6B182C]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{addAdminError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E6DFD6] px-4 text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingAdmin}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#6B182C] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#4D0F1E] disabled:opacity-60"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{isAddingAdmin ? 'Granting Access...' : 'Grant Admin Access'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
