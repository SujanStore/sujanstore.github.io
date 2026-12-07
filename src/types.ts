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
}

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';

export interface PurchasedItemSnapshot {
  code: string;
  name: string;
  nepaliName: string;
  price: number;
  quantity: number;
  subtotal: number;
  image: string;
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
  items: PurchasedItemSnapshot[];
  totalPieces: number;
  totalNpr: number;
  emailSent: boolean;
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
