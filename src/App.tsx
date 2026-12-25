/**
 * Revision History:
 * - Build 2 (2026-12-14): Wired ReturnPolicySection view, /return-policy/ URL routing, popstate,
 *   and onOpenReturnPolicy callbacks across Footer, AboutSection, ProductDetailView, and BagDrawer.
 */
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Heart,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AdminDashboard } from './components/AdminDashboard';
import { BagDrawer } from './components/BagDrawer';
import { BundlesView } from './components/BundlesView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { OrdersView } from './components/OrdersView';
import { ProductCard } from './components/ProductCard';
import { ProductDetailView } from './components/ProductDetailView';
import { ReturnPolicySection } from './components/ReturnPolicySection';
import { ReviewsSection } from './components/ReviewsSection';
import { SECTION_ORDER, SORT_LABELS } from './config/store';
import {
  fetchLiveCatalogSheet,
  formatNpr,
  loadLocalCatalog,
} from './lib/catalog';
import {
  SUPER_ADMIN_EMAIL,
  addAdminMember,
  auth,
  cancelPendingOrder,
  checkUserIsAdmin,
  ensureUserProfile,
  handleRedirectResult,
  removeAdminMember,
  saveCustomerReview,
  savePurchaseOrder,
  saveStoreOrder,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
  subscribeAdminOrders,
  subscribeAdmins,
  subscribeReviews,
  subscribeUserOrders,
  updateOrderStatusAdmin,
  updateUserProfileFields,
} from './lib/firebase';
import { type Language, TRANSLATIONS } from './lib/i18n';
import {
  buildOrderMessage,
  buildOrderMailtoUrl,
  buildGmailComposeUrl,
  buildOrderReference,
  buildWhatsAppUrl,
  submitOrderEmailNotification,
} from './lib/order';
import {
  applyPageSeo,
  getCanonicalProductUrl,
  isReturnPolicyPath,
  readProductCodeFromUrl,
  readSearchQueryFromUrl,
  syncUrlToProduct,
  syncUrlToReturnPolicy,
} from './lib/seo';
import {
  type AdminMember,
  type AdminRole,
  type CartEntry,
  type CustomerDetails,
  FilterTab,
  NavView,
  type OrderReceipt,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
  type ReviewItem,
  SortOption,
  type StoredOrder,
  type SyncState,
} from './types';

const STORAGE_CART_KEY = 'sujan_store_cart_v1';
const STORAGE_SAVED_KEY = 'sujan_store_saved_v1';
const STORAGE_CUSTOMER_KEY = 'sujan_store_customer_v1';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function StoreApp() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('idle');

  const [activeView, setActiveView] = useState<NavView>(() =>
    isReturnPolicyPath() ? NavView.RETURN_POLICY : NavView.COLLECTION
  );
  const [activeSection, setActiveSection] = useState<string>(() => {
    try {
      const path = window.location.pathname.toLowerCase();
      if (path.startsWith('/potli-bags') || path.startsWith('/collections/potli-bags')) {
        return 'Bags & Makhmal Clutches';
      }
      if (path.startsWith('/jari-malas') || path.startsWith('/annaprasan-mala')) {
        return 'Ceremonial Mala & Garlands';
      }
      if (
        path.startsWith('/bridal-sets') ||
        path.startsWith('/bridal-ghumto') ||
        path.startsWith('/nariwol-sets')
      ) {
        return 'Nariwol & Bridal Sets';
      }
      if (path.startsWith('/traditional-dhago') || path.startsWith('/lachha-dori')) {
        return 'Traditional Dhago';
      }
      if (path.startsWith('/ceremonial-essentials') || path.startsWith('/sindur-chopne')) {
        return 'Ceremonial Essentials';
      }
      if (path.startsWith('/bridal-shoes') || path.startsWith('/makhmal-shoes')) {
        return 'Footwear';
      }
      if (path.startsWith('/traditional-jewelry')) {
        return 'Bangles & Traditional Jewelry';
      }
    } catch {}
    return FilterTab.ALL;
  });
  const [searchQuery, setSearchQuery] = useState<string>(() => readSearchQueryFromUrl());
  const [sortOption, setSortOption] = useState<SortOption>(SortOption.FEATURED);

  const [selectedProductCode, setSelectedProductCode] = useState<string | null>(() =>
    readProductCodeFromUrl()
  );

  const [cart, setCart] = useState<Record<string, number>>(() =>
    readStoredJson<Record<string, number>>(STORAGE_CART_KEY, {})
  );
  const [savedCodes, setSavedCodes] = useState<string[]>(() =>
    readStoredJson<string[]>(STORAGE_SAVED_KEY, [])
  );
  const [customer, setCustomer] = useState<CustomerDetails>(() =>
    readStoredJson<CustomerDetails>(STORAGE_CUSTOMER_KEY, {
      fullName: '',
      phone: '',
      address: '',
      notes: '',
    })
  );

  const [bagOpen, setBagOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackerInitialId, setTrackerInitialId] = useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderReceipt, setOrderReceipt] = useState<OrderReceipt | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleOpenTracker = useCallback((orderId?: string) => {
    setTrackerInitialId(orderId || '');
    setTrackerOpen(true);
  }, []);

  // Bilingual Locale state
  const [locale, setLocale] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('sujan_store_locale_v1');
      return saved === 'ne' ? 'ne' : 'en';
    } catch {
      return 'en';
    }
  });

  const handleToggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next = prev === 'en' ? 'ne' : 'en';
      try {
        window.localStorage.setItem('sujan_store_locale_v1', next);
      } catch {}
      return next;
    });
  }, []);

  // Firebase Auth & Persistent Purchase History state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Multi-Admin & Review features
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [admins, setAdmins] = useState<AdminMember[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [adminOrders, setAdminOrders] = useState<StoredOrder[]>([]);
  const [adminOrdersLoading, setAdminOrdersLoading] = useState(false);
  const [customReviews, setCustomReviews] = useState<ReviewItem[]>([]);

  const isAdmin = useMemo(() => {
    if (!user?.email) return false;
    const email = user.email.toLowerCase();
    if (email === SUPER_ADMIN_EMAIL.toLowerCase()) return true;
    return isVerifiedAdmin || admins.some((a) => a.email.toLowerCase() === email);
  }, [user, isVerifiedAdmin, admins]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Check user admin privileges on authentication
  useEffect(() => {
    if (!authReady || !user) {
      setIsVerifiedAdmin(false);
      return;
    }
    const email = user.email?.toLowerCase();
    if (email === SUPER_ADMIN_EMAIL.toLowerCase()) {
      setIsVerifiedAdmin(true);
      return;
    }
    let cancelled = false;
    (async () => {
      const isAdm = await checkUserIsAdmin(email);
      if (!cancelled) {
        setIsVerifiedAdmin(isAdm);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Live listener for admins roster
  useEffect(() => {
    if (!isAdmin) {
      setAdmins([]);
      setAdminsLoading(false);
      return;
    }
    setAdminsLoading(true);
    const unsub = subscribeAdmins(
      (list) => {
        setAdmins(list);
        setAdminsLoading(false);
      },
      (err) => {
        console.error('Admins listener error:', err);
        setAdminsLoading(false);
      }
    );
    return unsub;
  }, [isAdmin]);

  // Live listener for customer reviews
  useEffect(() => {
    const unsub = subscribeReviews(
      (list) => setCustomReviews(list),
      (err) => console.error('Reviews listener error:', err)
    );
    return unsub;
  }, []);

  // Live listener for all customer orders when authenticated as admin
  useEffect(() => {
    if (isAdmin) {
      try {
        const admParam = new URLSearchParams(window.location.search).get('admin');
        if (admParam === 'tiktok') {
          setSelectedProductCode(null);
          setActiveView(NavView.ADMIN);
        }
      } catch {}
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setAdminOrders([]);
      setAdminOrdersLoading(false);
      return;
    }
    setAdminOrdersLoading(true);
    const unsub = subscribeAdminOrders(
      (list) => {
        setAdminOrders(list);
        setAdminOrdersLoading(false);
      },
      (err) => {
        console.error('Admin orders listener error:', err);
        setAdminOrdersLoading(false);
      }
    );
    return unsub;
  }, [isAdmin]);

  // Load/create user profile and subscribe to Purchase History when signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !user || !uid) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    let cancelled = false;
    setOrdersLoading(true);

    (async () => {
      try {
        const localCustomer = readStoredJson<CustomerDetails>(STORAGE_CUSTOMER_KEY, {
          fullName: '',
          phone: '',
          address: '',
          notes: '',
        });
        const localSaved = readStoredJson<string[]>(STORAGE_SAVED_KEY, []);
        const profile = await ensureUserProfile(user, localCustomer, localSaved);
        if (cancelled) return;

        // Merge saved delivery details from cloud profile
        setCustomer((prev) => ({
          fullName: profile.displayName || prev.fullName || user.displayName || '',
          phone: profile.phone || prev.phone,
          address: profile.address || prev.address,
          notes: profile.notes || prev.notes,
        }));

        // Merge local + cloud saved codes
        const mergedSaved = Array.from(new Set([...localSaved, ...profile.savedCodes]));
        setSavedCodes(mergedSaved);
        if (mergedSaved.length !== profile.savedCodes.length) {
          await updateUserProfileFields(user, { savedCodes: mergedSaved });
        }
      } catch (err) {
        console.error('Failed to sync shopper profile:', err);
      }
    })();

    const unsubscribeOrders = subscribeUserOrders(
      uid,
      (list) => {
        if (!cancelled) {
          setOrders(list);
          setOrdersLoading(false);
        }
      },
      (err) => {
        if (!cancelled) {
          setOrdersLoading(false);
          console.error('Order history listener error:', err.message);
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribeOrders();
    };
  }, [authReady, uid, user]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Persist cart, saved items, and customer details
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedCodes));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedCodes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(customer));
    } catch {
      // Ignore storage quota errors
    }
  }, [customer]);

  // Initial local catalog load + silent live Google Sheet sync
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const localItems = await loadLocalCatalog();
        if (!active) return;
        setAllProducts(localItems);
        setIsLoading(false);

        // Background sync with live sheet (fails silently if offline)
        setSyncState('syncing');
        try {
          const refreshed = await fetchLiveCatalogSheet(localItems);
          if (!active) return;
          setAllProducts(refreshed);
          setSyncState('synced');
        } catch {
          if (active) setSyncState('offline');
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load catalog.');
        setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Handle browser back/forward for ?product=, legacy ?item= URLs, and /return-policy/
  useEffect(() => {
    const handlePopState = () => {
      setSelectedProductCode(readProductCodeFromUrl());
      if (isReturnPolicyPath()) {
        setActiveView(NavView.RETURN_POLICY);
      } else {
        setActiveView((prev) => (prev === NavView.RETURN_POLICY ? NavView.COLLECTION : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Resolve selected product (case-insensitive match so legacy links like ?item=ss25-239 work!)
  const selectedProduct = useMemo(() => {
    if (!selectedProductCode) return undefined;
    const needle = selectedProductCode.toUpperCase();
    return allProducts.find((p) => p.code.toUpperCase() === needle);
  }, [allProducts, selectedProductCode]);

  // Keep canonical URL and dynamic SEO / Product JSON-LD synchronized
  useEffect(() => {
    if (selectedProduct) {
      syncUrlToProduct(selectedProduct.code, false);
      applyPageSeo(selectedProduct);
    } else if (activeView === NavView.RETURN_POLICY) {
      syncUrlToReturnPolicy(false);
      applyPageSeo(undefined, 'return-policy');
    } else if (!selectedProductCode) {
      syncUrlToProduct(null, false);
      applyPageSeo(undefined);
    }
  }, [activeView, selectedProduct, selectedProductCode]);

  const savedSet = useMemo(() => new Set(savedCodes), [savedCodes]);

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of allProducts) {
      counts[p.section] = (counts[p.section] ?? 0) + 1;
    }
    return counts;
  }, [allProducts]);

  const sections = useMemo(() => {
    const present = Object.keys(sectionCounts);
    return present.sort((a, b) => {
      const ra = SECTION_ORDER.indexOf(a);
      const rb = SECTION_ORDER.indexOf(b);
      if (ra !== -1 && rb !== -1) return ra - rb;
      if (ra !== -1) return -1;
      if (rb !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [sectionCounts]);

  const featuredProducts = useMemo(
    () => allProducts.filter((p) => p.highlight),
    [allProducts]
  );

  const newProductsCount = useMemo(
    () => allProducts.filter((p) => p.isNew).length,
    [allProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const normSearch = (s: string) =>
      s
        .toLowerCase()
        .replace(/[\s|/\-–—,()]+/g, ' ')
        .replace(/\bmalla\b/g, 'mala')
        .replace(/\bnariwal\b/g, 'nariwol')
        .replace(/\bsindoor\b/g, 'sindur')
        .replace(/\bmakhmali\b/g, 'makhmal')
        .replace(/\bannaprashan\b/g, 'annaprasan')
        .replace(/\bghumti\b/g, 'ghumto')
        .replace(/\bnaththi\b/g, 'natthi')
        .replace(/\balta\b/g, 'ala')
        .trim();
    const GEO_FILLERS = new Set(['buy', 'online', 'in', 'nepal', 'kathmandu']);
    const qNorm = normSearch(searchQuery);
    const allTokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];
    const coreTokens = allTokens.filter((t) => !GEO_FILLERS.has(t));
    const tokens = coreTokens.length > 0 ? coreTokens : allTokens;

    const list = allProducts.filter((p) => {
      if (activeSection === FilterTab.FEATURED && !p.highlight) return false;
      if (activeSection === FilterTab.NEW && !p.isNew) return false;
      if (
        activeSection !== FilterTab.ALL &&
        activeSection !== FilterTab.FEATURED &&
        activeSection !== FilterTab.NEW &&
        p.section !== activeSection
      ) {
        return false;
      }

      if (!q) return true;
      const rawHay = [
        p.darazName,
        p.name,
        p.nepaliName,
        p.code,
        p.section,
        p.group,
      ]
        .join(' ')
        .toLowerCase();
      if (rawHay.includes(q)) return true;
      if (tokens.length > 0) {
        const hayNorm = normSearch(rawHay);
        return tokens.every((tok) => hayNorm.includes(tok));
      }
      return false;
    });

    const sorted = [...list];
    if (sortOption === SortOption.FEATURED) {
      if (q) {
        const rankMatch = (p: Product) => {
          const codeMatch = p.code.toLowerCase() === q ? 4 : 0;
          const darazExact = p.darazName.toLowerCase().includes(q) ? 3 : 0;
          const nameExact = p.name.toLowerCase().includes(q) ? 2 : 0;
          return codeMatch + darazExact + nameExact;
        };
        sorted.sort(
          (a, b) =>
            rankMatch(b) - rankMatch(a) ||
            Number(b.highlight) - Number(a.highlight) ||
            Number(b.isNew) - Number(a.isNew)
        );
      } else {
        sorted.sort((a, b) => Number(b.highlight) - Number(a.highlight) || Number(b.isNew) - Number(a.isNew));
      }
    } else if (sortOption === SortOption.NEW_FIRST) {
      sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.code.localeCompare(a.code));
    } else if (sortOption === SortOption.PRICE_ASC) {
      sorted.sort((a, b) => (a.price || 999999) - (b.price || 999999));
    } else if (sortOption === SortOption.PRICE_DESC) {
      sorted.sort((a, b) => b.price - a.price);
    }
    return sorted;
  }, [allProducts, activeSection, searchQuery, sortOption]);

  const savedProducts = useMemo(
    () => allProducts.filter((p) => savedSet.has(p.code)),
    [allProducts, savedSet]
  );

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return allProducts
      .filter((p) => p.section === selectedProduct.section && p.code !== selectedProduct.code)
      .slice(0, 3);
  }, [allProducts, selectedProduct]);

  const cartEntries: CartEntry[] = useMemo(() => {
    const byCode = new Map(allProducts.map((p) => [p.code, p]));
    const list: CartEntry[] = [];
    for (const [code, quantity] of Object.entries(cart)) {
      if (quantity <= 0) continue;
      const product = byCode.get(code);
      if (!product) continue;
      list.push({
        product,
        quantity,
        subtotal: product.price * quantity,
      });
    }
    return list;
  }, [allProducts, cart]);

  const cartTotalPieces = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries]
  );

  const cartTotalNpr = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.subtotal, 0),
    [cartEntries]
  );

  // Handlers
  const handleOpenProduct = useCallback((code: string) => {
    setSelectedProductCode(code);
    syncUrlToProduct(code, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCloseProduct = useCallback(() => {
    setSelectedProductCode(null);
    syncUrlToProduct(null, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((view: NavView, presetFeatured = false) => {
    setSelectedProductCode(null);
    if (view === NavView.RETURN_POLICY) {
      syncUrlToReturnPolicy(true);
    } else {
      try {
        if (isReturnPolicyPath()) {
          window.history.pushState({ view }, '', '/');
        } else {
          syncUrlToProduct(null, true);
        }
      } catch {
        syncUrlToProduct(null, true);
      }
    }
    setActiveView(view);
    if (view === NavView.COLLECTION) {
      setActiveSection(presetFeatured ? FilterTab.FEATURED : FilterTab.ALL);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectSection = useCallback((section: string) => {
    setSelectedProductCode(null);
    syncUrlToProduct(null, false);
    setActiveView(NavView.COLLECTION);
    setActiveSection(section);
  }, []);

  const handleUpdateQty = useCallback(
    (code: string, delta: number) => {
      setCart((prev) => {
        const nextQty = (prev[code] ?? 0) + delta;
        const copy = { ...prev };
        if (nextQty <= 0) {
          delete copy[code];
        } else {
          copy[code] = nextQty;
        }
        return copy;
      });
      if (delta > 0) {
        showToast('Added to shopping bag');
      }
    },
    [showToast]
  );

  const handleRemoveFromCart = useCallback(
    (code: string) => {
      setCart((prev) => {
        const copy = { ...prev };
        delete copy[code];
        return copy;
      });
      showToast('Removed from bag');
    },
    [showToast]
  );

  const handleToggleSaved = useCallback(
    (code: string) => {
      setSavedCodes((prev) => {
        const exists = prev.includes(code);
        const next = exists ? prev.filter((c) => c !== code) : [...prev, code];
        showToast(exists ? 'Removed from saved pieces' : 'Saved to wishlist');
        if (user) {
          void updateUserProfileFields(user, { savedCodes: next }).catch((err) => {
            console.error('Failed to sync saved wishlist:', err);
          });
        }
        return next;
      });
    },
    [showToast, user]
  );

  const [authErrorModal, setAuthErrorModal] = useState<{
    code: string;
    message: string;
    domain: string;
  } | null>(null);

  // Check if a full-page redirect completed when the app mounts
  useEffect(() => {
    handleRedirectResult()
      .then((cred) => {
        if (cred?.user) {
          showToast(`Signed in as ${cred.user.displayName || cred.user.email || 'Shopper'}`);
        }
      })
      .catch((err) => {
        console.error('Redirect sign-in error on mount:', err);
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        const message =
          typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message?: unknown }).message)
            : String(err);

        if (code && code !== 'auth/popup-closed-by-user') {
          setAuthErrorModal({
            code,
            message,
            domain: window.location.hostname,
          });
        }
      });
  }, [showToast]);

  const handleSignInWithGoogle = useCallback(
    async (mode: 'popup' | 'redirect' = 'popup') => {
      setIsSigningIn(true);
      setAuthErrorModal(null);
      try {
        if (mode === 'redirect') {
          await signInWithGoogleRedirect();
          return;
        }
        const cred = await signInWithGoogle();
        showToast(`Signed in as ${cred.user.displayName || cred.user.email || 'Shopper'}`);
      } catch (err) {
        console.error('Google Sign-In Error:', err);
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        const message =
          typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message?: unknown }).message)
            : String(err);

        if (code === 'auth/popup-closed-by-user') {
          showToast('Google sign-in popup was closed.');
          return;
        }

        setAuthErrorModal({
          code: code || 'auth/unknown',
          message,
          domain: window.location.hostname,
        });
      } finally {
        setIsSigningIn(false);
      }
    },
    [showToast]
  );

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setOrders([]);
    showToast('Signed out of New Sujan Store.');
  }, [showToast]);

  const handleSaveDeliveryDetails = useCallback(
    async (next: CustomerDetails) => {
      setCustomer(next);
      if (user) {
        try {
          await updateUserProfileFields(user, {
            displayName: next.fullName,
            phone: next.phone,
            address: next.address,
            notes: next.notes,
          });
          showToast('Delivery details saved to your account.');
        } catch {
          showToast('Saved locally — cloud sync failed.');
        }
      } else {
        showToast('Delivery details saved.');
      }
    },
    [showToast, user]
  );

  const handleReorder = useCallback(
    (order: StoredOrder) => {
      setCart((prev) => {
        const next = { ...prev };
        for (const item of order.items) {
          next[item.code] = (next[item.code] ?? 0) + item.quantity;
        }
        return next;
      });
      setBagOpen(true);
      showToast(`Added ${order.totalPieces} pieces from ${order.orderId} to your bag.`);
    },
    [showToast]
  );

  const handleCancelOrder = useCallback(
    async (orderId: string) => {
      if (!user) return;
      try {
        await cancelPendingOrder(user.uid, orderId);
        showToast(`Order ${orderId} cancelled.`);
      } catch {
        showToast('Unable to cancel order right now.');
      }
    },
    [showToast, user]
  );

  const handleAddItemsToCart = useCallback(
    (items: { code: string; quantity: number }[]) => {
      setCart((prev) => {
        const next = { ...prev };
        for (const item of items) {
          next[item.code] = (next[item.code] ?? 0) + item.quantity;
        }
        return next;
      });
      showToast(
        locale === 'ne'
          ? `प्याकेजका ${items.length} सामग्रीहरू झोलामा थपियो।`
          : `Added ${items.length} bundle items to your shopping bag.`
      );
    },
    [locale, showToast]
  );

  const handleAddReview = useCallback(
    async (reviewData: {
      authorName: string;
      city: string;
      ceremony: string;
      rating: number;
      comment: string;
    }) => {
      await saveCustomerReview(reviewData);
      showToast(
        locale === 'ne'
          ? 'धन्यवाद! तपाईंको समीक्षा प्रकाशित भएको छ।'
          : 'Thank you! Your verified review has been published.'
      );
    },
    [locale, showToast]
  );

  const handleUpdateOrderStatusAdmin = useCallback(
    async (targetUserId: string, orderId: string, nextStatus: OrderStatus) => {
      await updateOrderStatusAdmin(targetUserId, orderId, nextStatus);
      showToast(
        locale === 'ne'
          ? `अर्डर ${orderId} को स्थिति "${nextStatus}" मा परिवर्तन भयो।`
          : `Order ${orderId} status updated to ${nextStatus}.`
      );
    },
    [locale, showToast]
  );

  const handleUpdatePaymentStatusAdmin = useCallback(
    async (targetUserId: string, orderId: string, nextPaymentStatus: PaymentStatus) => {
      await updateOrderStatusAdmin(targetUserId, orderId, undefined, nextPaymentStatus);
      showToast(
        locale === 'ne'
          ? `अर्डर ${orderId} भुक्तानी: "${nextPaymentStatus === 'paid' ? 'सम्पन्न' : 'बाँकी'}"`
          : `Order ${orderId} payment set to ${nextPaymentStatus === 'paid' ? 'Paid' : 'Unpaid'}.`
      );
    },
    [locale, showToast]
  );

  const handleAddAdmin = useCallback(
    async (params: { email: string; name: string; role: AdminRole }) => {
      if (!user?.email) return;
      await addAdminMember({
        ...params,
        addedBy: user.email,
      });
      showToast(
        locale === 'ne'
          ? `${params.name} (${params.email}) लाई व्यवस्थापक अधिकार प्रदान गरियो।`
          : `Granted administrator privileges to ${params.name} (${params.email}).`
      );
    },
    [locale, showToast, user]
  );

  const handleRemoveAdmin = useCallback(
    async (adminId: string, email: string) => {
      await removeAdminMember(adminId, email);
      showToast(
        locale === 'ne'
          ? `${email} को व्यवस्थापक पहुँच हटाइयो।`
          : `Removed administrator privileges for ${email}.`
      );
    },
    [locale, showToast]
  );

  const handleCopyText = useCallback(
    async (text: string, feedback: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(feedback);
      } catch {
        showToast('Please copy the text manually.');
      }
    },
    [showToast]
  );

  const handleShareProduct = useCallback(
    async (product: Product) => {
      const canonicalUrl = getCanonicalProductUrl(product.code);
      if (navigator.share) {
        try {
          await navigator.share({
            title: `${product.name} — New Sujan Store`,
            text: `${product.name} (${product.code}) at New Sujan Store Kathmandu`,
            url: canonicalUrl,
          });
          return;
        } catch {
          // Fallback to clipboard
        }
      }
      await handleCopyText(canonicalUrl, 'Product link copied to clipboard.');
    },
    [handleCopyText]
  );

  const handleManualSync = useCallback(async () => {
    setSyncState('syncing');
    try {
      const refreshed = await fetchLiveCatalogSheet(allProducts);
      setAllProducts(refreshed);
      setSyncState('synced');
      showToast('Catalog updated from live sheet.');
    } catch {
      setSyncState('offline');
      showToast('Showing bundled catalog — live sheet unreachable.');
    }
  }, [allProducts, showToast]);

  const handlePlaceOrder = useCallback(
    async (
      mode: 'whatsapp' | 'copy',
      paymentMethod: PaymentMethod = 'cod',
      paymentTxnId?: string
    ) => {
      if (cartEntries.length === 0) return;
      setIsSubmittingOrder(true);
      try {
        const orderId = buildOrderReference();
        const paymentStatus: PaymentStatus =
          paymentMethod === 'cod' ? 'cod' : paymentTxnId ? 'paid' : 'pending';

        const message = buildOrderMessage(
          orderId,
          cartEntries,
          cartTotalPieces,
          cartTotalNpr,
          customer,
          paymentMethod,
          paymentTxnId
        );
        const whatsAppUrl = buildWhatsAppUrl(message);
        const draftBase = {
          orderId,
          createdAt: new Date().toISOString(),
          customer: { ...customer },
          entries: cartEntries,
          totalPieces: cartTotalPieces,
          totalNpr: cartTotalNpr,
          paymentMethod,
          paymentStatus,
          paymentTxnId,
          message,
          whatsAppUrl,
        };
        const mailtoUrl = buildOrderMailtoUrl(draftBase);
        const gmailUrl = buildGmailComposeUrl(draftBase);
        const draftReceipt = { ...draftBase, mailtoUrl, gmailUrl };

        const emailSent = await submitOrderEmailNotification(draftReceipt);
        const fullReceipt: OrderReceipt = { ...draftReceipt, emailSent };
        setOrderReceipt(fullReceipt);
        setCart({});

        // 1. Centralized Store Order Queue (Firestore store_orders)
        try {
          await saveStoreOrder(fullReceipt, mode, paymentMethod, paymentStatus, paymentTxnId);
        } catch (err) {
          console.error('Could not save to centralized store_orders:', err);
        }

        // 2. Shopper Purchase History (if signed in)
        if (user) {
          try {
            await savePurchaseOrder(user, fullReceipt, mode);
          } catch (err) {
            console.error('Could not save order to purchase history:', err);
          }
        }

        if (mode === 'copy') {
          await handleCopyText(message, `Order ${orderId} summary copied.`);
        } else {
          showToast(`Order ${orderId} ready to send on WhatsApp.`);
        }
      } finally {
        setIsSubmittingOrder(false);
      }
    },
    [cartEntries, cartTotalNpr, cartTotalPieces, customer, handleCopyText, showToast, user]
  );

  const showHero =
    activeView === NavView.COLLECTION &&
    !selectedProduct &&
    searchQuery.trim() === '' &&
    activeSection === FilterTab.ALL;

  const filterTabs = useMemo(
    () => [
      { key: FilterTab.ALL, label: `All (${allProducts.length})` },
      ...(featuredProducts.length > 0
        ? [{ key: FilterTab.FEATURED, label: `Featured (${featuredProducts.length})` }]
        : []),
      ...(newProductsCount > 0
        ? [{ key: FilterTab.NEW, label: `New Arrivals (${newProductsCount})` }]
        : []),
      ...sections.map((section) => ({
        key: section,
        label: `${section} (${sectionCounts[section] ?? 0})`,
      })),
    ],
    [allProducts.length, featuredProducts.length, newProductsCount, sectionCounts, sections]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#181314]">
      <Header
        activeView={activeView}
        isFeaturedActive={activeSection === FilterTab.FEATURED}
        savedCount={savedProducts.length}
        orderCount={orders.length}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        cartTotalPieces={cartTotalPieces}
        locale={locale}
        onToggleLocale={handleToggleLocale}
        onNavigate={handleNavigate}
        onOpenBag={() => setBagOpen(true)}
        onOpenTracker={() => handleOpenTracker()}
      />

      <main className="flex-1">
        {selectedProduct ? (
          <ProductDetailView
            product={selectedProduct}
            relatedProducts={relatedProducts}
            quantity={cart[selectedProduct.code] ?? 0}
            isSaved={savedSet.has(selectedProduct.code)}
            locale={locale}
            cart={cart}
            savedSet={savedSet}
            onBack={handleCloseProduct}
            onSelectSection={handleSelectSection}
            onOpenProduct={handleOpenProduct}
            onUpdateQty={handleUpdateQty}
            onToggleSaved={handleToggleSaved}
            onCopyCode={(code) => void handleCopyText(code, `Copied SKU ${code}`)}
            onShareProduct={(p) => void handleShareProduct(p)}
            onOpenBag={() => setBagOpen(true)}
            onOpenReturnPolicy={() => handleNavigate(NavView.RETURN_POLICY, false)}
          />
        ) : activeView === NavView.BUNDLES ? (
          <BundlesView
            allProducts={allProducts}
            locale={locale}
            onAddItemsToCart={handleAddItemsToCart}
            onOpenProduct={handleOpenProduct}
            onOpenBag={() => setBagOpen(true)}
          />
        ) : activeView === NavView.REVIEWS ? (
          <ReviewsSection
            customReviews={customReviews}
            locale={locale}
            onAddReview={handleAddReview}
            onOpenProduct={handleOpenProduct}
          />
        ) : activeView === NavView.ADMIN && isAdmin ? (
          <AdminDashboard
            user={user}
            products={allProducts}
            orders={adminOrders}
            ordersLoading={adminOrdersLoading}
            admins={admins}
            adminsLoading={adminsLoading}
            locale={locale}
            onUpdateOrderStatus={handleUpdateOrderStatusAdmin}
            onUpdatePaymentStatus={handleUpdatePaymentStatusAdmin}
            onAddAdmin={handleAddAdmin}
            onRemoveAdmin={handleRemoveAdmin}
            onOpenProduct={handleOpenProduct}
            onRefreshOrders={() => {
              if (isAdmin) {
                setAdminOrdersLoading(true);
                const unsub = subscribeAdminOrders(
                  (list) => {
                    setAdminOrders(list);
                    setAdminOrdersLoading(false);
                  },
                  () => setAdminOrdersLoading(false)
                );
                return unsub;
              }
            }}
          />
        ) : activeView === NavView.ORDERS ? (
          <OrdersView
            user={user}
            authReady={authReady}
            isSigningIn={isSigningIn}
            orders={orders}
            ordersLoading={ordersLoading}
            customer={customer}
            onSignInWithGoogle={handleSignInWithGoogle}
            onSignInWithGoogleRedirect={() => handleSignInWithGoogle('redirect')}
            onSignOut={handleSignOut}
            onSaveDeliveryDetails={handleSaveDeliveryDetails}
            onOpenProduct={handleOpenProduct}
            onReorder={handleReorder}
            onCancelOrder={handleCancelOrder}
            onBrowseCollection={() => handleNavigate(NavView.COLLECTION, false)}
          />
        ) : activeView === NavView.ABOUT ? (
          <AboutSection
            productCount={allProducts.length}
            onBrowseCollection={() => handleNavigate(NavView.COLLECTION, false)}
            onOpenReturnPolicy={() => handleNavigate(NavView.RETURN_POLICY, false)}
          />
        ) : activeView === NavView.RETURN_POLICY ? (
          <ReturnPolicySection
            locale={locale}
            onBrowseCollection={() => handleNavigate(NavView.COLLECTION, false)}
            onBrowseShoes={() => {
              handleSelectSection('Footwear');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeView === NavView.SAVED ? (
          <div className="mx-auto max-w-[1200px] px-4 pb-20 pt-8 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E6DFD6] pb-5">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#181314]">
                  Saved Pieces
                </h1>
                <p className="mt-1 text-sm text-[#61585A] tabular-nums">
                  {savedProducts.length}{' '}
                  {savedProducts.length === 1 ? 'curated item' : 'curated items'} in your wishlist
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleNavigate(NavView.COLLECTION, false)}
                className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-[#6B182C] hover:underline"
              >
                <span>Explore Full Collection</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {savedProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E6DFD6] bg-white px-6 py-16 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F9EFF1] text-[#6B182C]">
                  <Heart className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-[#181314]">
                  No saved items yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#61585A]">
                  Tap the heart icon on any Jari Mala, Makhmal bag, or bridal set to keep your
                  favorites together.
                </p>
                <button
                  type="button"
                  onClick={() => handleNavigate(NavView.COLLECTION, false)}
                  className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                >
                  Browse Collection
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
                {savedProducts.map((product) => (
                  <ProductCard
                    key={product.code}
                    product={product}
                    quantity={cart[product.code] ?? 0}
                    isSaved={true}
                    locale={locale}
                    onOpenDetail={handleOpenProduct}
                    onUpdateQty={handleUpdateQty}
                    onToggleSaved={handleToggleSaved}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
            {/* Editorial Storefront Hero */}
            {showHero && (
              <HeroSection
                featuredProducts={featuredProducts}
                totalCount={allProducts.length}
                locale={locale}
                onExploreFeatured={() => setActiveSection(FilterTab.FEATURED)}
                onExploreBridal={() => setActiveSection('Nariwol & Bridal Sets')}
                onOpenProduct={handleOpenProduct}
              />
            )}

            {/* Catalog Controls Bar */}
            <section aria-label="Catalog Filters" className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61585A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by Daraz name, Jari Mala, Velvet Potli, Ghumto, नेपाली नाम, or code (e.g. SS25-239)..."
                    aria-label="Search products"
                    className="h-11 w-full rounded-xl border border-[#E6DFD6] bg-white pl-10 pr-10 text-sm text-[#181314] placeholder:text-[#61585A] focus:border-[#6B182C] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#61585A] hover:text-[#181314]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="relative flex items-center">
                    <SlidersHorizontal
                      className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#61585A]"
                      aria-hidden="true"
                    />
                    <select
                      aria-label="Sort products"
                      value={sortOption}
                      onChange={(e) => setSortOption(e.target.value as SortOption)}
                      className="h-11 appearance-none rounded-xl border border-[#E6DFD6] bg-white pl-9 pr-8 text-xs font-semibold text-[#181314] focus:border-[#6B182C] focus:outline-none"
                    >
                      {Object.values(SortOption).map((opt) => (
                        <option key={opt} value={opt}>
                          {SORT_LABELS[opt]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleManualSync()}
                    disabled={syncState === 'syncing'}
                    title="Refresh catalog prices and availability"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3.5 text-xs font-semibold text-[#61585A] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                </div>
              </div>

              {/* Interactive Segmented Category Tabs */}
              <div
                role="tablist"
                aria-label="Product Categories"
                className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
              >
                {filterTabs.map((tab) => {
                  const isActive = activeSection === tab.key;
                  return (
                    <button
                      key={tab.key}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => setActiveSection(tab.key)}
                      className={`h-9 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        isActive
                          ? 'bg-[#6B182C] text-white'
                          : 'bg-[#EFEAE2] text-[#4A4344] hover:bg-[#E5DDD2] hover:text-[#181314]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Results Header */}
            <div className="mt-7 mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6DFD6] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#181314]">
                {activeSection === FilterTab.ALL
                  ? 'Complete Collection'
                  : activeSection === FilterTab.FEATURED
                    ? 'Featured Signatures'
                    : activeSection === FilterTab.NEW
                      ? 'New Arrivals'
                      : activeSection}
              </h2>
              <div className="flex items-center gap-3 text-xs text-[#61585A] tabular-nums">
                <span>
                  {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'piece' : 'pieces'}
                </span>
                {(searchQuery.trim() !== '' || activeSection !== FilterTab.ALL) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveSection(FilterTab.ALL);
                      }}
                      className="font-semibold text-[#6B182C] hover:underline"
                    >
                      Reset filters
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Product Grid States */}
            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-[#E6DFD6] bg-white"
                  >
                    <div className="aspect-square animate-pulse bg-[#EFEAE2]" />
                    <div className="space-y-2.5 p-4">
                      <div className="h-3 w-24 animate-pulse rounded bg-[#EFEAE2]" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-[#EFEAE2]" />
                      <div className="h-5 w-20 animate-pulse rounded bg-[#EFEAE2]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border border-[#E6DFD6] bg-white px-6 py-16 text-center">
                <h3 className="font-display text-xl font-semibold text-[#181314]">
                  Unable to load catalog
                </h3>
                <p className="mt-2 text-sm text-[#61585A]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-5 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E6DFD6] bg-white px-6 py-16 text-center">
                <h3 className="font-display text-xl font-semibold text-[#181314]">
                  No matching pieces found
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#61585A]">
                  Try searching by product code (e.g. SS25-239), Nepali name, category, or clear
                  your active filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveSection(FilterTab.ALL);
                  }}
                  className="mt-5 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                >
                  Show All Products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.code}
                    product={product}
                    quantity={cart[product.code] ?? 0}
                    isSaved={savedSet.has(product.code)}
                    locale={locale}
                    onOpenDetail={handleOpenProduct}
                    onUpdateQty={handleUpdateQty}
                    onToggleSaved={handleToggleSaved}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer
        sections={sections}
        onSelectSection={(sec) => {
          handleSelectSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAbout={() => handleNavigate(NavView.ABOUT, false)}
        onOpenReturnPolicy={() => handleNavigate(NavView.RETURN_POLICY, false)}
        onOpenTracker={() => handleOpenTracker()}
      />

      {/* Compact Floating Bag Summary Bar when Bag has items and Drawer is closed */}
      {cartEntries.length > 0 && !bagOpen && (
        <div className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-[540px]">
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex h-12 w-full items-center justify-between gap-3 rounded-xl border border-[#C9A24D]/40 bg-[#181314]/95 px-4 text-white shadow-xl backdrop-blur-md transition-transform hover:scale-[1.01]"
          >
            <span className="flex items-center gap-2.5 text-xs font-medium text-[#E6C97E] tabular-nums">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>
                {cartTotalPieces} {cartTotalPieces === 1 ? 'piece' : 'pieces'} · Est.{' '}
                {formatNpr(cartTotalNpr)}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-white whitespace-nowrap">
              <span>Review Bag</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      {/* Slide-Over Bag & Checkout Drawer */}
      <BagDrawer
        open={bagOpen}
        entries={cartEntries}
        totalPieces={cartTotalPieces}
        totalNpr={cartTotalNpr}
        customer={customer}
        isSignedIn={Boolean(user)}
        isSigningIn={isSigningIn}
        isSubmittingOrder={isSubmittingOrder}
        orderReceipt={orderReceipt}
        onClose={() => setBagOpen(false)}
        onDismissReceipt={() => setOrderReceipt(null)}
        onOpenProduct={handleOpenProduct}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveFromCart}
        onUpdateCustomer={setCustomer}
        onSignInWithGoogle={handleSignInWithGoogle}
        onOpenOrders={() => handleNavigate(NavView.ORDERS, false)}
        onOpenTracker={handleOpenTracker}
        onOpenReturnPolicy={() => handleNavigate(NavView.RETURN_POLICY, false)}
        onPlaceOrder={handlePlaceOrder}
        onCopyText={(text, fb) => void handleCopyText(text, fb)}
      />

      {/* Public Order Status Tracker Modal */}
      <OrderTrackerModal
        open={trackerOpen}
        initialOrderId={trackerInitialId}
        onClose={() => setTrackerOpen(false)}
        onOpenProduct={handleOpenProduct}
      />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-lg bg-[#181314] px-4 py-2 text-center text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Actionable Auth Error Diagnostics Modal */}
      {authErrorModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/60 backdrop-blur-xs"
            onClick={() => setAuthErrorModal(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E6DFD6] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9EFF1] text-[#6B182C]">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#181314]">
                    Google Sign-In Diagnostics
                  </h3>
                  <p className="text-xs text-[#61585A]">
                    Error code: <code className="font-mono text-[#6B182C] font-bold">{authErrorModal.code}</code>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAuthErrorModal(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#61585A] hover:bg-[#FAF8F5] hover:text-[#181314]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs text-[#61585A]">
              {authErrorModal.code === 'auth/unauthorized-domain' ? (
                <>
                  <div className="rounded-xl bg-[#FFFBEB] p-3.5 text-[#B45309]">
                    <p className="font-semibold text-sm">Domain not registered in Firebase Authorized Domains</p>
                    <p className="mt-1 leading-relaxed">
                      Google OAuth requires each active domain to be added to your Firebase project. Current domain:
                    </p>
                    <p className="mt-1.5">
                      <code className="rounded bg-white px-2 py-1 font-mono text-xs font-bold text-[#181314] border border-[#FDE68A]">
                        {authErrorModal.domain}
                      </code>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] p-4 space-y-2.5">
                    <p className="font-semibold text-[#181314] text-xs">How to fix in 1 minute:</p>
                    <ol className="list-decimal pl-4 space-y-1.5 text-[#181314]">
                      <li>
                        Click the button below to open <strong>Firebase Console &gt; Authorized domains</strong> for project <code className="font-mono text-[#6B182C]">swift-signal-d4cnq</code>.
                      </li>
                      <li>Click <strong>Add domain</strong>.</li>
                      <li>Add <code className="font-mono font-bold text-[#6B182C]">{authErrorModal.domain}</code> and <code className="font-mono font-bold text-[#6B182C]">sujanstore.com.np</code>.</li>
                      <li>Click <strong>Save</strong> and return here to sign in!</li>
                    </ol>
                  </div>

                  <a
                    href="https://console.firebase.google.com/project/swift-signal-d4cnq/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                  >
                    <span>Open Firebase Authorized Domains</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </>
              ) : authErrorModal.code === 'auth/operation-not-allowed' ? (
                <>
                  <div className="rounded-xl bg-[#FFFBEB] p-3.5 text-[#B45309]">
                    <p className="font-semibold text-sm">Google Sign-in Provider Not Enabled</p>
                    <p className="mt-1 leading-relaxed">
                      Google sign-in needs to be toggled on in the Firebase Console with a project support email.
                    </p>
                  </div>

                  <a
                    href="https://console.firebase.google.com/project/swift-signal-d4cnq/authentication/providers"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                  >
                    <span>Enable Google in Firebase Console</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </>
              ) : authErrorModal.code === 'auth/popup-blocked' || authErrorModal.code === 'auth/cancelled-popup-request' ? (
                <>
                  <div className="rounded-xl bg-[#F9EFF1] p-3.5 text-[#6B182C]">
                    <p className="font-semibold text-sm">Popup Window Blocked by Browser</p>
                    <p className="mt-1 leading-relaxed">
                      Your browser or preview container prevented the Google popup window from opening. You can sign in using a full-page redirect instead.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthErrorModal(null);
                      void handleSignInWithGoogle('redirect');
                    }}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                  >
                    <span>Sign in with Full-Page Redirect</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="rounded-xl bg-[#F9EFF1] p-3.5 text-[#6B182C]">
                    <p className="font-semibold text-sm">Sign-In Notice</p>
                    <p className="mt-1 leading-relaxed">
                      {authErrorModal.message || 'An error occurred during authentication.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthErrorModal(null);
                      void handleSignInWithGoogle('redirect');
                    }}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                  >
                    <span>Try Full-Page Redirect Sign-In</span>
                  </button>
                </>
              )}

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setAuthErrorModal(null)}
                  className="text-xs font-semibold text-[#61585A] hover:text-[#181314]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('New Sujan Store error boundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E6DFD6] bg-white p-6 text-center">
            <img
              src="/sujan_store_logo.png"
              alt="New Sujan Store"
              className="mx-auto h-14 w-14 rounded-full bg-[#4B0E1E] p-2 object-contain"
            />
            <h1 className="mt-4 font-display text-xl font-semibold text-[#181314]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#61585A]">
              Please reload the page to continue browsing New Sujan Store.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white"
            >
              Reload Store
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreApp />
    </ErrorBoundary>
  );
}
