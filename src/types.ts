/**
 * Revision History:
 * - Build 2 (2026-12-14): Added RETURN_POLICY to NavView for the dedicated Return & Exchange Policy page.
 */
export interface Product {
  code: string;
  name: string;
  nepaliName: string;
  darazName: string;
  group: string;
  section: string;
  price: number;
  highlight: boolean;
  images: string[];
  isNew: boolean;
}

export interface RawCatalogItem {
  code: string;
  name: string;
  nepali_name?: string;
  daraz_name?: string;
  group?: string;
  section?: string;
  price?: number;
  highlight?: boolean;
  images?: string[];
  is_new?: boolean;
}

export interface CartEntry {
  product: Product;
  quantity: number;
  subtotal: number;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
  notes: string;
}

export interface OrderReceipt {
  orderId: string;
  createdAt: string;
  customer: CustomerDetails;
  entries: CartEntry[];
  totalPieces: number;
  totalNpr: number;
  message: string;
  whatsAppUrl: string;
  emailSent: boolean;
  mailtoUrl?: string;
  gmailUrl?: string;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentTxnId?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cod' | 'fonepay_qr' | 'esewa_qr';
export type PaymentStatus = 'pending' | 'paid' | 'cod';

export interface PurchasedItemSnapshot {
  code: string;
  name: string;
  nepaliName: string;
  price: number;
  quantity: number;
  subtotal: number;
  image: string;
}

export interface StoreOrderRecord {
  orderId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  channel: 'whatsapp' | 'copy' | 'email' | 'web';
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentTxnId?: string;
  items: PurchasedItemSnapshot[];
  totalPieces: number;
  totalNpr: number;
  emailSent: boolean;
  adminNotes?: string;
  createdAtMs: number;
  updatedAtMs?: number;
}

export interface StoredOrder {
  orderId: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  channel: 'whatsapp' | 'copy';
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentTxnId?: string;
  items: PurchasedItemSnapshot[];
  totalPieces: number;
  totalNpr: number;
  emailSent: boolean;
  adminNotes?: string;
  createdAtMs: number;
}

export interface CeremonyBundle {
  id: string;
  title: string;
  nepaliTitle: string;
  tagline: string;
  nepaliTagline: string;
  description: string;
  nepaliDescription: string;
  category: 'pasni' | 'marriage' | 'festive';
  productCodes: string[];
  ritualChecklist: { en: string; ne: string }[];
  accentColor: string;
}

export interface ReviewItem {
  id: string;
  authorName: string;
  city: string;
  ceremony: string;
  rating: number;
  comment: string;
  nepaliComment?: string;
  date: string;
  verifiedPurchase: boolean;
  eventImage?: string;
}

export enum SortOption {
  FEATURED = 'FEATURED',
  NEW_FIRST = 'NEW_FIRST',
  PRICE_ASC = 'PRICE_ASC',
  PRICE_DESC = 'PRICE_DESC',
}

export enum FilterTab {
  ALL = 'All',
  FEATURED = 'Featured',
  NEW = 'New',
}

export enum NavView {
  COLLECTION = 'collection',
  BUNDLES = 'bundles',
  REVIEWS = 'reviews',
  SAVED = 'saved',
  ORDERS = 'orders',
  ABOUT = 'about',
  RETURN_POLICY = 'return-policy', // Dedicated Return & Exchange Policy view
  ADMIN = 'admin',
}

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline';
export type Language = 'en' | 'ne';

export type AdminRole = 'admin' | 'manager' | 'staff';

export interface AdminMember {
  adminId: string;
  email: string;
  name: string;
  role: AdminRole;
  addedBy: string;
  addedAt: string;
  updatedAt: string;
}

export type SocialInboxPlatform = 'facebook' | 'instagram';
export type SocialInboxKind = 'comment' | 'dm';
export type SocialInboxStatus = 'unread' | 'replied' | 'archived';

export interface SocialInboxItem {
  id: string;
  platform: SocialInboxPlatform;
  kind: SocialInboxKind;
  senderName: string;
  senderId: string;
  text: string;
  postId?: string;
  permalink?: string;
  status: SocialInboxStatus;
  createdAtMs: number;
  updatedAtMs?: number;
}
