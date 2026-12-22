import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { apiClient } from '../lib/api';
import {
  checkIsAdmin,
  clearCartItems,
  fetchCartItems,
  fetchCoupons,
  fetchProducts,
  removeCartItem,
  upsertCartItem,
} from '../lib/firestoreService';
import type {
  ActiveView,
  CartItem,
  Coupon,
  Order,
  Product,
  ProductCategory,
  ToastMessage,
} from '../types/marketplace';

const GUEST_CART_KEY = 'utsavkart_guest_cart_v1';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;

  products: Product[];
  productsLoading: boolean;
  usingSeedFallback: boolean;
  refreshProducts: () => Promise<void>;

  coupons: Coupon[];
  refreshCoupons: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  appliedCoupon: Coupon | null;
  setAppliedCoupon: (coupon: Coupon | null) => void;

  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  selectedProduct: Product | null;
  openProduct: (product: Product) => void;
  lastOrder: Order | null;
  setLastOrder: (order: Order | null) => void;

  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: 'All' | ProductCategory;
  setSelectedCategory: (cat: 'All' | ProductCategory) => void;

  toasts: ToastMessage[];
  pushToast: (kind: ToastMessage['kind'], text: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadGuestCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items: CartItem[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [usingSeedFallback, setUsingSeedFallback] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => loadGuestCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const [restProducts, firestoreProducts] = await Promise.all([
        apiClient.getCatalogFallback().catch(() => [] as Product[]),
        fetchProducts().catch(() => [] as Product[]),
      ]);

      const mergedMap = new Map<string, Product>();
      for (const p of restProducts) mergedMap.set(p.id, p);
      // Overlay Firestore admin edits & newly created products on top
      for (const fp of firestoreProducts) mergedMap.set(fp.id, fp);

      // Put Firestore-backed products first while preserving all 350 catalog entries
      const firestoreIds = new Set(firestoreProducts.map((p) => p.id));
      const merged = [
        ...firestoreProducts,
        ...Array.from(mergedMap.values()).filter((p) => !firestoreIds.has(p.id)),
      ];

      setProducts(merged);
      setUsingSeedFallback(firestoreProducts.length === 0);
      setSelectedProduct((prev) => {
        if (!prev) return null;
        return merged.find((p) => p.id === prev.id) || prev;
      });
    } catch {
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const refreshCoupons = useCallback(async () => {
    try {
      const firestoreCoupons = await fetchCoupons();
      if (firestoreCoupons.length > 0) {
        setCoupons(firestoreCoupons);
      } else {
        const restCoupons = await apiClient.getCouponsFallback();
        setCoupons(restCoupons);
      }
    } catch {
      try {
        const restCoupons = await apiClient.getCouponsFallback();
        setCoupons(restCoupons);
      } catch {
        setCoupons([]);
      }
    }
  }, []);

  useEffect(() => {
    void refreshProducts();
    void refreshCoupons();
  }, [refreshProducts, refreshCoupons]);

  // Firebase Auth listener + guest cart sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminStatus = await checkIsAdmin(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(adminStatus);

        try {
          const remoteCart = await fetchCartItems(nextUser.uid);
          const guestCart = loadGuestCart();
          if (guestCart.length > 0) {
            const merged = new Map<string, CartItem>();
            for (const item of remoteCart) merged.set(item.productId, item);
            for (const g of guestCart) {
              const existing = merged.get(g.productId);
              const nextQty = Math.min(20, (existing?.quantity || 0) + g.quantity);
              const combined: CartItem = { ...g, quantity: nextQty };
              merged.set(g.productId, combined);
              await upsertCartItem(nextUser.uid, combined);
            }
            const nextList = Array.from(merged.values());
            setCart(nextList);
            saveGuestCart([]);
          } else {
            setCart(remoteCart);
          }
        } catch {
          // Retain current cart if fetch encounters transient issue
        }
      } else {
        setIsAdmin(false);
        setCart(loadGuestCart());
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'Signed in with Google.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        pushToast('error', 'Unable to complete Google sign-in.');
      }
    }
  }, [pushToast]);

  const logOut = useCallback(async () => {
    await signOut(auth);
    setAppliedCoupon(null);
    if (activeView === 'admin' || activeView === 'orders' || activeView === 'checkout') {
      setActiveView('home');
    }
    pushToast('info', 'Signed out successfully.');
  }, [activeView, pushToast]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        pushToast('error', 'This product is currently out of stock.');
        return;
      }
      const existing = cart.find((c) => c.productId === product.id);
      const nextQty = Math.min(20, Math.min(product.stock, (existing?.quantity || 0) + quantity));
      const item: CartItem = {
        productId: product.id,
        title: product.title,
        brand: product.brand,
        price: product.price,
        mrp: product.mrp,
        imageUrl: product.imageUrl || '',
        quantity: nextQty,
      };

      const nextCart = existing
        ? cart.map((c) => (c.productId === product.id ? item : c))
        : [...cart, item];

      setCart(nextCart);
      setCartOpen(true);

      if (user) {
        try {
          await upsertCartItem(user.uid, item);
        } catch {
          pushToast('error', 'Could not sync cart to cloud.');
          return;
        }
      } else {
        saveGuestCart(nextCart);
      }
      pushToast('success', `Added ${product.title.slice(0, 34)} to bag.`);
    },
    [cart, user, pushToast]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      if (quantity <= 0) {
        const nextCart = cart.filter((c) => c.productId !== productId);
        setCart(nextCart);
        if (user) {
          await removeCartItem(user.uid, productId);
        } else {
          saveGuestCart(nextCart);
        }
        return;
      }
      const clamped = Math.min(20, Math.max(1, Math.round(quantity)));
      const target = cart.find((c) => c.productId === productId);
      if (!target) return;
      const updated = { ...target, quantity: clamped };
      const nextCart = cart.map((c) => (c.productId === productId ? updated : c));
      setCart(nextCart);
      if (user) {
        await upsertCartItem(user.uid, updated);
      } else {
        saveGuestCart(nextCart);
      }
    },
    [cart, user]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      const nextCart = cart.filter((c) => c.productId !== productId);
      setCart(nextCart);
      if (user) {
        await removeCartItem(user.uid, productId);
      } else {
        saveGuestCart(nextCart);
      }
      pushToast('info', 'Item removed from bag.');
    },
    [cart, user, pushToast]
  );

  const clearCart = useCallback(async () => {
    const current = [...cart];
    setCart([]);
    setAppliedCoupon(null);
    if (user && current.length > 0) {
      await clearCartItems(user.uid, current);
    } else {
      saveGuestCart([]);
    }
  }, [cart, user]);

  const openProduct = useCallback((product: Product) => {
    setSelectedProduct(product);
    setActiveView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const value: AppContextValue = {
    user,
    authReady,
    isAdmin,
    signIn,
    logOut,
    products,
    productsLoading,
    usingSeedFallback,
    refreshProducts,
    coupons,
    refreshCoupons,
    cart,
    cartCount,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    appliedCoupon,
    setAppliedCoupon,
    activeView,
    setActiveView,
    selectedProduct,
    openProduct,
    lastOrder,
    setLastOrder,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
