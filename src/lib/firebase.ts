import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  type User,
  getAuth,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AdminMember,
  AdminRole,
  CustomerDetails,
  OrderReceipt,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PurchasedItemSnapshot,
  SocialInboxItem,
  SocialInboxKind,
  SocialInboxPlatform,
  SocialInboxStatus,
  StoreOrderRecord,
  StoredOrder,
} from '../types';

export const SUPER_ADMIN_EMAIL = 'sthapit.rojan@gmail.com';

export async function checkUserIsAdmin(email: string | null | undefined): Promise<boolean> {
  if (!email) return false;
  const clean = email.toLowerCase();
  if (clean === SUPER_ADMIN_EMAIL.toLowerCase()) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', clean));
    return snap.exists();
  } catch {
    return false;
  }
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithGoogleRedirect() {
  return signInWithRedirect(auth, googleProvider);
}

export async function handleRedirectResult() {
  try {
    return await getRedirectResult(auth);
  } catch (err) {
    console.error('getRedirectResult caught error:', err);
    throw err;
  }
}

export async function signOutUser() {
  return signOut(auth);
}

// Defensive payload clamping aligned verbatim with firebase-blueprint.json & firestore.rules
function clampStr(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function clampSavedCodes(codes: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of codes) {
    const clean = clampStr(String(raw ?? ''), 40);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 200) break;
    }
  }
  return out;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  savedCodes: string[];
}

export async function ensureUserProfile(
  user: User,
  localCustomer: CustomerDetails,
  localSavedCodes: string[]
): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName ?? user.displayName ?? ''),
        email: String(data.email ?? user.email ?? ''),
        phone: String(data.phone ?? ''),
        address: String(data.address ?? ''),
        notes: String(data.notes ?? ''),
        savedCodes: Array.isArray(data.savedCodes)
          ? clampSavedCodes(data.savedCodes.map(String))
          : [],
      };
    }

    const initialProfile: UserProfileRecord = {
      uid: user.uid,
      displayName: clampStr(localCustomer.fullName || user.displayName || 'Shopper', 120),
      email: clampStr(user.email || '', 200),
      phone: clampStr(localCustomer.phone || '', 40),
      address: clampStr(localCustomer.address || '', 300),
      notes: clampStr(localCustomer.notes || '', 500),
      savedCodes: clampSavedCodes(localSavedCodes),
    };

    await setDoc(ref, {
      ...initialProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  user: User,
  updates: {
    displayName?: string;
    phone?: string;
    address?: string;
    notes?: string;
    savedCodes?: string[];
  }
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = clampStr(updates.displayName, 120);
  }
  if (updates.phone !== undefined) {
    payload.phone = clampStr(updates.phone, 40);
  }
  if (updates.address !== undefined) {
    payload.address = clampStr(updates.address, 300);
  }
  if (updates.notes !== undefined) {
    payload.notes = clampStr(updates.notes, 500);
  }
  if (updates.savedCodes !== undefined) {
    payload.savedCodes = clampSavedCodes(updates.savedCodes);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function savePurchaseOrder(
  user: User,
  receipt: OrderReceipt,
  channel: 'whatsapp' | 'copy'
): Promise<void> {
  // Master Gate: Ensure parent user document exists before creating subcollection order
  await ensureUserProfile(user, receipt.customer, []);

  const orderId = clampStr(receipt.orderId.replace(/[^a-zA-Z0-9_-]/g, ''), 64);
  const path = `users/${user.uid}/orders/${orderId}`;
  const orderRef = doc(db, 'users', user.uid, 'orders', orderId);

  const items: PurchasedItemSnapshot[] = receipt.entries.slice(0, 50).map((entry) => ({
    code: clampStr(entry.product.code, 40),
    name: clampStr(entry.product.name, 160),
    nepaliName: clampStr(entry.product.nepaliName || '', 160),
    price: Math.max(0, Math.min(1000000, Number(entry.product.price) || 0)),
    quantity: Math.max(1, Math.min(100, Math.floor(entry.quantity))),
    subtotal: Math.max(0, Math.min(5000000, Number(entry.subtotal) || 0)),
    image: clampStr(entry.product.images[0] ?? '', 300),
  }));

  const totalPieces = Math.max(
    1,
    Math.min(500, items.reduce((sum, item) => sum + item.quantity, 0))
  );
  const totalNpr = Math.max(0, Math.min(5000000, Number(receipt.totalNpr) || 0));

  try {
    await setDoc(orderRef, {
      orderId,
      userId: user.uid,
      customerName: clampStr(receipt.customer.fullName || user.displayName || 'Customer', 120),
      customerPhone: clampStr(receipt.customer.phone, 40),
      deliveryAddress: clampStr(receipt.customer.address, 300),
      notes: clampStr(receipt.customer.notes || '', 500),
      channel,
      status: 'pending' as OrderStatus,
      items,
      totalPieces,
      totalNpr,
      emailSent: Boolean(receipt.emailSent),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Also sync delivery details onto the shopper profile for faster future checkouts
    await updateUserProfileFields(user, {
      displayName: receipt.customer.fullName,
      phone: receipt.customer.phone,
      address: receipt.customer.address,
      notes: receipt.customer.notes,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeUserOrders(
  uid: string,
  onOrders: (orders: StoredOrder[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/orders`;
  const ordersQuery = query(
    collection(db, 'users', uid, 'orders'),
    where('userId', '==', uid),
    limit(50)
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const list: StoredOrder[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdAt = d.createdAt;
        const createdAtMs =
          createdAt instanceof Timestamp ? createdAt.toMillis() : Date.now();
        return {
          orderId: String(d.orderId ?? docSnap.id),
          userId: String(d.userId ?? uid),
          customerName: String(d.customerName ?? ''),
          customerPhone: String(d.customerPhone ?? ''),
          deliveryAddress: String(d.deliveryAddress ?? ''),
          notes: String(d.notes ?? ''),
          channel: d.channel === 'copy' ? 'copy' : 'whatsapp',
          status: (d.status as OrderStatus) || 'pending',
          items: Array.isArray(d.items) ? (d.items as PurchasedItemSnapshot[]) : [],
          totalPieces: Number(d.totalPieces ?? 0),
          totalNpr: Number(d.totalNpr ?? 0),
          emailSent: Boolean(d.emailSent),
          createdAtMs,
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveStoreOrder(
  receipt: OrderReceipt,
  channel: 'whatsapp' | 'copy' | 'email' | 'web',
  paymentMethod: PaymentMethod = 'cod',
  paymentStatus: PaymentStatus = 'pending',
  paymentTxnId?: string
): Promise<void> {
  const orderId = clampStr(receipt.orderId.replace(/[^a-zA-Z0-9_-]/g, ''), 64);
  const path = `store_orders/${orderId}`;
  const orderRef = doc(db, 'store_orders', orderId);

  const items: PurchasedItemSnapshot[] = receipt.entries.slice(0, 50).map((entry) => ({
    code: clampStr(entry.product.code, 40),
    name: clampStr(entry.product.name, 160),
    nepaliName: clampStr(entry.product.nepaliName || '', 160),
    price: Math.max(0, Math.min(1000000, Number(entry.product.price) || 0)),
    quantity: Math.max(1, Math.min(100, Math.floor(entry.quantity))),
    subtotal: Math.max(0, Math.min(5000000, Number(entry.subtotal) || 0)),
    image: clampStr(entry.product.images[0] ?? '', 300),
  }));

  const totalPieces = Math.max(
    1,
    Math.min(500, items.reduce((sum, item) => sum + item.quantity, 0))
  );
  const totalNpr = Math.max(0, Math.min(5000000, Number(receipt.totalNpr) || 0));

  const payload: Record<string, unknown> = {
    orderId,
    customerName: clampStr(receipt.customer.fullName || 'Customer', 120),
    customerPhone: clampStr(receipt.customer.phone, 40),
    deliveryAddress: clampStr(receipt.customer.address, 300),
    notes: clampStr(receipt.customer.notes || '', 500),
    channel,
    status: 'pending' as OrderStatus,
    paymentMethod,
    paymentStatus,
    items,
    totalPieces,
    totalNpr,
    emailSent: Boolean(receipt.emailSent),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (paymentTxnId && paymentTxnId.trim()) {
    payload.paymentTxnId = clampStr(paymentTxnId.trim(), 100);
  }

  try {
    await setDoc(orderRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeStoreOrders(
  onOrders: (orders: StoreOrderRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'store_orders';
  const ordersQuery = query(collection(db, 'store_orders'), limit(100));

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const list: StoreOrderRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdAt = d.createdAt;
        const updatedAt = d.updatedAt;
        const createdAtMs =
          createdAt instanceof Timestamp ? createdAt.toMillis() : Date.now();
        const updatedAtMs =
          updatedAt instanceof Timestamp ? updatedAt.toMillis() : createdAtMs;

        return {
          orderId: String(d.orderId ?? docSnap.id),
          customerName: String(d.customerName ?? ''),
          customerPhone: String(d.customerPhone ?? ''),
          deliveryAddress: String(d.deliveryAddress ?? ''),
          notes: String(d.notes ?? ''),
          channel: (d.channel as StoreOrderRecord['channel']) || 'whatsapp',
          status: (d.status as OrderStatus) || 'pending',
          paymentMethod: (d.paymentMethod as PaymentMethod) || 'cod',
          paymentStatus: (d.paymentStatus as PaymentStatus) || 'pending',
          paymentTxnId: d.paymentTxnId ? String(d.paymentTxnId) : undefined,
          items: Array.isArray(d.items) ? (d.items as PurchasedItemSnapshot[]) : [],
          totalPieces: Number(d.totalPieces ?? 0),
          totalNpr: Number(d.totalNpr ?? 0),
          emailSent: Boolean(d.emailSent),
          adminNotes: d.adminNotes ? String(d.adminNotes) : undefined,
          createdAtMs,
          updatedAtMs,
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateStoreOrderStatus(
  orderId: string,
  updates: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    adminNotes?: string;
  }
): Promise<void> {
  const cleanId = clampStr(orderId.replace(/[^a-zA-Z0-9_-]/g, ''), 64);
  const path = `store_orders/${cleanId}`;
  const ref = doc(db, 'store_orders', cleanId);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status) payload.status = updates.status;
  if (updates.paymentStatus) payload.paymentStatus = updates.paymentStatus;
  if (updates.adminNotes !== undefined) payload.adminNotes = clampStr(updates.adminNotes, 500);

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupStoreOrder(orderId: string): Promise<StoreOrderRecord | null> {
  const cleanId = clampStr(orderId.trim().replace(/[^a-zA-Z0-9_-]/g, ''), 64);
  if (!cleanId) return null;
  const path = `store_orders/${cleanId}`;
  const ref = doc(db, 'store_orders', cleanId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const d = snap.data();
    const createdAt = d.createdAt;
    const updatedAt = d.updatedAt;
    const createdAtMs =
      createdAt instanceof Timestamp ? createdAt.toMillis() : Date.now();
    const updatedAtMs =
      updatedAt instanceof Timestamp ? updatedAt.toMillis() : createdAtMs;

    return {
      orderId: String(d.orderId ?? snap.id),
      customerName: String(d.customerName ?? ''),
      customerPhone: String(d.customerPhone ?? ''),
      deliveryAddress: String(d.deliveryAddress ?? ''),
      notes: String(d.notes ?? ''),
      channel: (d.channel as StoreOrderRecord['channel']) || 'whatsapp',
      status: (d.status as OrderStatus) || 'pending',
      paymentMethod: (d.paymentMethod as PaymentMethod) || 'cod',
      paymentStatus: (d.paymentStatus as PaymentStatus) || 'pending',
      paymentTxnId: d.paymentTxnId ? String(d.paymentTxnId) : undefined,
      items: Array.isArray(d.items) ? (d.items as PurchasedItemSnapshot[]) : [],
      totalPieces: Number(d.totalPieces ?? 0),
      totalNpr: Number(d.totalNpr ?? 0),
      emailSent: Boolean(d.emailSent),
      adminNotes: d.adminNotes ? String(d.adminNotes) : undefined,
      createdAtMs,
      updatedAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function cancelPendingOrder(uid: string, orderId: string): Promise<void> {
  const path = `users/${uid}/orders/${orderId}`;
  const ref = doc(db, 'users', uid, 'orders', orderId);
  try {
    await updateDoc(ref, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCustomerReview(review: {
  authorName: string;
  city: string;
  ceremony: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const reviewId = `rev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const path = `reviews/${reviewId}`;
  const ref = doc(db, 'reviews', reviewId);
  try {
    await setDoc(ref, {
      reviewId,
      authorName: clampStr(review.authorName, 100),
      city: clampStr(review.city, 100),
      ceremony: clampStr(review.ceremony, 100),
      rating: Math.max(1, Math.min(5, Math.floor(review.rating))),
      comment: clampStr(review.comment, 1000),
      verifiedPurchase: true,
      createdAt: serverTimestamp(),
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeReviews(
  onReviews: (reviews: any[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'reviews';
  const q = query(collection(db, 'reviews'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          authorName: String(d.authorName ?? ''),
          city: String(d.city ?? ''),
          ceremony: String(d.ceremony ?? ''),
          rating: Number(d.rating ?? 5),
          comment: String(d.comment ?? ''),
          date: d.createdAt instanceof Timestamp ? d.createdAt.toDate().toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          verifiedPurchase: Boolean(d.verifiedPurchase),
        };
      });
      onReviews(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAdminOrders(
  onOrders: (orders: StoredOrder[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'store_orders';
  const q = query(collection(db, 'store_orders'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: StoredOrder[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const createdAt = d.createdAt;
        const createdAtMs =
          createdAt instanceof Timestamp ? createdAt.toMillis() : Date.now();
        return {
          orderId: String(d.orderId ?? docSnap.id),
          userId: String(d.userId ?? 'guest'),
          customerName: String(d.customerName ?? ''),
          customerPhone: String(d.customerPhone ?? ''),
          deliveryAddress: String(d.deliveryAddress ?? ''),
          notes: String(d.notes ?? ''),
          channel: (d.channel as StoredOrder['channel']) || 'whatsapp',
          status: (d.status as OrderStatus) || 'pending',
          paymentMethod: (d.paymentMethod as PaymentMethod) || 'cod',
          paymentStatus: (d.paymentStatus as PaymentStatus) || 'pending',
          paymentTxnId: d.paymentTxnId ? String(d.paymentTxnId) : undefined,
          items: Array.isArray(d.items) ? (d.items as PurchasedItemSnapshot[]) : [],
          totalPieces: Number(d.totalPieces ?? 0),
          totalNpr: Number(d.totalNpr ?? 0),
          emailSent: Boolean(d.emailSent),
          adminNotes: d.adminNotes ? String(d.adminNotes) : undefined,
          createdAtMs,
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateOrderStatusAdmin(
  userId: string,
  orderId: string,
  newStatus?: OrderStatus,
  paymentStatus?: PaymentStatus,
  adminNotes?: string
): Promise<void> {
  const cleanId = clampStr(orderId.replace(/[^a-zA-Z0-9_-]/g, ''), 64);
  const storePath = `store_orders/${cleanId}`;
  const storeRef = doc(db, 'store_orders', cleanId);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (newStatus) payload.status = newStatus;
  if (paymentStatus) payload.paymentStatus = paymentStatus;
  if (adminNotes !== undefined) payload.adminNotes = clampStr(adminNotes, 500);

  try {
    await updateDoc(storeRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, storePath);
  }

  if (userId && userId !== 'guest') {
    const userRef = doc(db, 'users', userId, 'orders', cleanId);
    const userPayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (newStatus) userPayload.status = newStatus;
    if (paymentStatus) userPayload.paymentStatus = paymentStatus;
    try {
      await updateDoc(userRef, userPayload);
    } catch {
      // Ignore if user doc does not exist
    }
  }
}

export function subscribeAdmins(
  onAdmins: (admins: AdminMember[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'admins';
  const q = query(collection(db, 'admins'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: AdminMember[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const addedAt =
          d.addedAt instanceof Timestamp
            ? d.addedAt.toDate().toISOString()
            : new Date().toISOString();
        const updatedAt =
          d.updatedAt instanceof Timestamp
            ? d.updatedAt.toDate().toISOString()
            : new Date().toISOString();
        return {
          adminId: docSnap.id,
          email: String(d.email ?? docSnap.id),
          name: String(d.name ?? 'Store Admin'),
          role: (d.role as AdminRole) || 'admin',
          addedBy: String(d.addedBy ?? 'Owner'),
          addedAt,
          updatedAt,
        };
      });

      // Always ensure the founder/super admin is included at the top
      const hasSuper = list.some(
        (a) => a.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
      );
      const combined = hasSuper
        ? list
        : [
            {
              adminId: SUPER_ADMIN_EMAIL.toLowerCase(),
              email: SUPER_ADMIN_EMAIL,
              name: 'Sujan Store Owner',
              role: 'admin' as AdminRole,
              addedBy: 'Founder',
              addedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...list,
          ];
      onAdmins(combined);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function addAdminMember(params: {
  email: string;
  name: string;
  role: AdminRole;
  addedBy: string;
}): Promise<void> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const path = `admins/${normalizedEmail}`;
  const ref = doc(db, 'admins', normalizedEmail);
  try {
    await setDoc(ref, {
      adminId: normalizedEmail,
      email: normalizedEmail,
      name: params.name.trim(),
      role: params.role,
      addedBy: params.addedBy.trim(),
      addedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAdminMember(
  adminId: string,
  params: { name: string; role: AdminRole }
): Promise<void> {
  const path = `admins/${adminId}`;
  const ref = doc(db, 'admins', adminId);
  try {
    await updateDoc(ref, {
      name: params.name.trim(),
      role: params.role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeAdminMember(
  adminId: string,
  email: string
): Promise<void> {
  if (email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('The primary store owner cannot be removed.');
  }
  const path = `admins/${adminId}`;
  const ref = doc(db, 'admins', adminId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeSocialInbox(
  onUpdate: (items: SocialInboxItem[]) => void,
  onError: (error: Error) => void
): () => void {
  const path = 'social_inbox';
  const q = query(collection(db, path), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SocialInboxItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const createdAtVal = d.createdAt as { toMillis?: () => number } | string | number | undefined;
        let createdAtMs = Date.now();
        if (createdAtVal && typeof createdAtVal === 'object' && typeof createdAtVal.toMillis === 'function') {
          createdAtMs = createdAtVal.toMillis();
        } else if (typeof createdAtVal === 'number') {
          createdAtMs = createdAtVal;
        } else if (typeof createdAtVal === 'string') {
          const parsed = Date.parse(createdAtVal);
          if (!Number.isNaN(parsed)) createdAtMs = parsed;
        }

        const updatedAtVal = d.updatedAt as { toMillis?: () => number } | string | number | undefined;
        let updatedAtMs: number | undefined;
        if (updatedAtVal && typeof updatedAtVal === 'object' && typeof updatedAtVal.toMillis === 'function') {
          updatedAtMs = updatedAtVal.toMillis();
        } else if (typeof updatedAtVal === 'number') {
          updatedAtMs = updatedAtVal;
        } else if (typeof updatedAtVal === 'string') {
          const parsed = Date.parse(updatedAtVal);
          if (!Number.isNaN(parsed)) updatedAtMs = parsed;
        }

        const platform: SocialInboxPlatform = d.platform === 'instagram' ? 'instagram' : 'facebook';
        const kind: SocialInboxKind = d.kind === 'dm' ? 'dm' : 'comment';
        const status: SocialInboxStatus =
          d.status === 'replied' || d.status === 'archived' ? d.status : 'unread';

        return {
          id: docSnap.id,
          platform,
          kind,
          senderName: typeof d.senderName === 'string' && d.senderName.trim() ? d.senderName : 'Customer',
          senderId: typeof d.senderId === 'string' ? d.senderId : '',
          text: typeof d.text === 'string' ? d.text : '',
          postId: typeof d.postId === 'string' && d.postId ? d.postId : undefined,
          permalink: typeof d.permalink === 'string' && d.permalink ? d.permalink : undefined,
          status,
          createdAtMs,
          updatedAtMs,
        };
      });

      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateSocialInboxStatus(
  messageId: string,
  status: SocialInboxStatus
): Promise<void> {
  const path = `social_inbox/${messageId}`;
  const ref = doc(db, 'social_inbox', messageId);
  try {
    await updateDoc(ref, {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSocialInboxItem(messageId: string): Promise<void> {
  const path = `social_inbox/${messageId}`;
  const ref = doc(db, 'social_inbox', messageId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
