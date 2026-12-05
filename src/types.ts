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
  SAVED = 'saved',
  ABOUT = 'about',
}

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline';
