import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { OperationType, handleFirestoreError } from './firestoreErrors';
import { sanitizeId } from './format';
import type {
  CartItem,
  Coupon,
  Order,
  OrderStatus,
  Product,
  Question,
  ReturnRefundMethod,
  Review,
  UserProfile,
} from '../types/marketplace';
import { ADMIN_EMAIL } from '../types/marketplace';
import { apiClient } from './api';

// -----------------------------------------------------------------------------
// Admin Check
// -----------------------------------------------------------------------------
export async function checkIsAdmin(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (email && emailVerified && email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', sanitizeId(uid)));
    return snap.exists();
  } catch {
    return false;
  }
}

// -----------------------------------------------------------------------------
// Products
// -----------------------------------------------------------------------------
export async function fetchProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function saveProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeId(product.id);
  const path = `products/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      sku: product.sku.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40),
      title: product.title.trim().slice(0, 140),
      brand: product.brand.trim().slice(0, 60),
      category: product.category,
      description: product.description.trim().slice(0, 1800),
      price: Math.max(1, Math.round(Number(product.price))),
      mrp: Math.max(Math.round(Number(product.price)), Math.round(Number(product.mrp))),
      stock: Math.max(0, Math.round(Number(product.stock))),
      ratingAvg: Math.min(5, Math.max(0, Number(product.ratingAvg || 0))),
      reviewCount: Math.max(0, Math.round(Number(product.reviewCount || 0))),
      imageUrl: String(product.imageUrl || '').trim().slice(0, 300),
      sellerName: (product.sellerName || 'UtsavKart Assured').trim().slice(0, 80),
      isFlashDeal: Boolean(product.isFlashDeal),
      updatedAt: serverTimestamp(),
    };
    if (product.fallbackTone) payload.fallbackTone = product.fallbackTone.slice(0, 32);
    if (product.warranty) payload.warranty = product.warranty.slice(0, 100);
    if (product.flashDealEndsAt) payload.flashDealEndsAt = product.flashDealEndsAt.slice(0, 40);
    if (product.highlights) payload.highlights = product.highlights.slice(0, 6).map((h) => h.slice(0, 140));
    if (product.specs) payload.specs = product.specs;

    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'products', safeId), payload);
    } else {
      await updateDoc(doc(db, 'products', safeId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeProduct(productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${safeId}`);
  }
}

// Explicit admin-triggered seed (seeds flagship 10 items + coupons for quota efficiency)
export async function seedCatalogFromBackend(): Promise<{ productsSeeded: number; couponsSeeded: number }> {
  try {
    const [products, coupons] = await Promise.all([
      apiClient.getCatalogFallback(),
      apiClient.getCouponsFallback(),
    ]);
    const flagship = products.slice(0, 10);
    const batch = writeBatch(db);
    for (const p of flagship) {
      const ref = doc(db, 'products', sanitizeId(p.id));
      batch.set(ref, {
        sku: p.sku.slice(0, 40),
        title: p.title.slice(0, 140),
        brand: p.brand.slice(0, 60),
        category: p.category,
        description: p.description.slice(0, 1800),
        price: p.price,
        mrp: p.mrp,
        stock: p.stock,
        ratingAvg: p.ratingAvg,
        reviewCount: p.reviewCount,
        imageUrl: p.imageUrl || '',
        fallbackTone: p.fallbackTone || 'charcoal-copper',
        sellerName: p.sellerName,
        warranty: p.warranty || '1 Year Warranty',
        highlights: (p.highlights || []).slice(0, 6),
        specs: p.specs || {},
        isFlashDeal: Boolean(p.isFlashDeal),
        ...(p.flashDealEndsAt ? { flashDealEndsAt: p.flashDealEndsAt } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const c of coupons) {
      const ref = doc(db, 'coupons', sanitizeId(c.code));
      batch.set(ref, {
        code: c.code,
        description: c.description.slice(0, 140),
        discountType: c.discountType,
        value: c.value,
        minCartValue: c.minCartValue,
        maxDiscount: c.maxDiscount,
        active: Boolean(c.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { productsSeeded: flagship.length, couponsSeeded: coupons.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

// -----------------------------------------------------------------------------
// Reviews
// -----------------------------------------------------------------------------
export async function fetchReviews(productId: string): Promise<Review[]> {
  const safeProd = sanitizeId(productId);
  try {
    const q = query(
      collection(db, 'products', safeProd, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `products/${safeProd}/reviews`);
  }
}

export async function addReview(
  productId: string,
  rating: number,
  title: string,
  comment: string,
  currentAvg: number,
  currentCount: number
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required to submit a review.');
  const safeProd = sanitizeId(productId);
  const reviewId = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));

  try {
    const newCount = currentCount + 1;
    const newAvg = Number((((currentAvg * currentCount) + clampedRating) / newCount).toFixed(2));
    const batch = writeBatch(db);
    batch.set(doc(db, 'products', safeProd, 'reviews', reviewId), {
      productId: safeProd,
      authorId: user.uid,
      authorName: (user.displayName || 'UtsavKart Shopper').slice(0, 80),
      rating: clampedRating,
      title: title.trim().slice(0, 100),
      comment: comment.trim().slice(0, 1000),
      verifiedPurchase: true,
      helpfulCount: 0,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'products', safeProd), {
      ratingAvg: Math.min(5, Math.max(0, newAvg)),
      reviewCount: newCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${safeProd}/reviews/${reviewId}`);
  }
}

export async function markReviewHelpful(productId: string, reviewId: string): Promise<void> {
  const safeProd = sanitizeId(productId);
  const safeRev = sanitizeId(reviewId);
  try {
    await updateDoc(doc(db, 'products', safeProd, 'reviews', safeRev), {
      helpfulCount: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${safeProd}/reviews/${safeRev}`);
  }
}

// -----------------------------------------------------------------------------
// Questions & Answers
// -----------------------------------------------------------------------------
export async function fetchQuestions(productId: string): Promise<Question[]> {
  const safeProd = sanitizeId(productId);
  try {
    const q = query(
      collection(db, 'products', safeProd, 'questions'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `products/${safeProd}/questions`);
  }
}

export async function postQuestion(productId: string, questionText: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required to ask a question.');
  const safeProd = sanitizeId(productId);
  const qId = `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'products', safeProd, 'questions', qId), {
      productId: safeProd,
      askerId: user.uid,
      askerName: (user.displayName || 'UtsavKart Shopper').slice(0, 80),
      question: questionText.trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${safeProd}/questions/${qId}`);
  }
}

export async function answerQuestion(productId: string, questionId: string, answerText: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Admin sign in required.');
  const safeProd = sanitizeId(productId);
  const safeQ = sanitizeId(questionId);
  try {
    await updateDoc(doc(db, 'products', safeProd, 'questions', safeQ), {
      answer: answerText.trim().slice(0, 800),
      answeredBy: (user.displayName || 'UtsavKart Store Team').slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${safeProd}/questions/${safeQ}`);
  }
}

// -----------------------------------------------------------------------------
// Coupons
// -----------------------------------------------------------------------------
export async function fetchCoupons(): Promise<Coupon[]> {
  try {
    const q = query(collection(db, 'coupons'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

export async function saveCoupon(coupon: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  try {
    const payload: Record<string, unknown> = {
      code,
      description: coupon.description.trim().slice(0, 140),
      discountType: coupon.discountType,
      value: Math.max(1, Number(coupon.value)),
      minCartValue: Math.max(0, Number(coupon.minCartValue)),
      maxDiscount: Math.max(0, Number(coupon.maxDiscount)),
      active: Boolean(coupon.active),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'coupons', code), payload);
    } else {
      await updateDoc(doc(db, 'coupons', code), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `coupons/${code}`);
  }
}

export async function removeCoupon(code: string): Promise<void> {
  const safeCode = sanitizeId(code);
  try {
    await deleteDoc(doc(db, 'coupons', safeCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${safeCode}`);
  }
}

// -----------------------------------------------------------------------------
// User Profile & Cart
// -----------------------------------------------------------------------------
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${safeUid}`);
  }
}

export async function saveUserProfile(profile: Omit<UserProfile, 'updatedAt'>): Promise<void> {
  const safeUid = sanitizeId(profile.ownerId);
  try {
    await setDoc(doc(db, 'users', safeUid), {
      ownerId: safeUid,
      displayName: profile.displayName.trim().slice(0, 80),
      email: profile.email.trim().slice(0, 120),
      ...(profile.phone ? { phone: profile.phone.trim().slice(0, 15) } : {}),
      addresses: (profile.addresses || []).slice(0, 5),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}`);
  }
}

export async function fetchCartItems(uid: string): Promise<CartItem[]> {
  const safeUid = sanitizeId(uid);
  try {
    const q = query(collection(db, 'users', safeUid, 'cart'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CartItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/cart`);
  }
}

export async function upsertCartItem(uid: string, item: CartItem): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeItem = sanitizeId(item.productId);
  try {
    await setDoc(doc(db, 'users', safeUid, 'cart', safeItem), {
      productId: safeItem,
      title: item.title.slice(0, 140),
      brand: (item.brand || '').slice(0, 60),
      price: Math.max(1, item.price),
      mrp: Math.max(item.price, item.mrp),
      imageUrl: (item.imageUrl || '').slice(0, 300),
      quantity: Math.min(20, Math.max(1, Math.round(item.quantity))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}/cart/${safeItem}`);
  }
}

export async function removeCartItem(uid: string, productId: string): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeItem = sanitizeId(productId);
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'cart', safeItem));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/cart/${safeItem}`);
  }
}

export async function clearCartItems(uid: string, items: CartItem[]): Promise<void> {
  const safeUid = sanitizeId(uid);
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      batch.delete(doc(db, 'users', safeUid, 'cart', sanitizeId(item.productId)));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/cart`);
  }
}

// -----------------------------------------------------------------------------
// Orders
// -----------------------------------------------------------------------------
export async function fetchMyOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function placeOrder(order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const orderId = sanitizeId(`ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
  try {
    const payload: Record<string, unknown> = {
      orderNumber: order.orderNumber.slice(0, 32),
      ownerId: order.ownerId,
      customerName: order.customerName.trim().slice(0, 80),
      customerEmail: order.customerEmail.trim().slice(0, 120),
      shippingAddress: {
        fullName: order.shippingAddress.fullName.trim().slice(0, 80),
        phone: order.shippingAddress.phone.trim().slice(0, 15),
        line1: order.shippingAddress.line1.trim().slice(0, 180),
        city: order.shippingAddress.city.trim().slice(0, 60),
        state: order.shippingAddress.state.trim().slice(0, 60),
        pincode: order.shippingAddress.pincode.trim(),
      },
      items: order.items.slice(0, 25),
      paymentMethod: order.paymentMethod,
      ...(order.paymentRef ? { paymentRef: order.paymentRef.slice(0, 80) } : {}),
      ...(order.couponCode ? { couponCode: order.couponCode.slice(0, 24) } : {}),
      subtotal: Math.max(0, Math.round(order.subtotal)),
      mrpSavings: Math.max(0, Math.round(order.mrpSavings)),
      couponDiscount: Math.max(0, Math.round(order.couponDiscount)),
      deliveryFee: Math.max(0, Math.round(order.deliveryFee)),
      totalAmount: Math.max(0, Math.round(order.totalAmount)),
      status: 'placed',
      estimatedDelivery: order.estimatedDelivery.slice(0, 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'orders', orderId), payload);
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrderStatusAdmin(orderId: string, status: OrderStatus): Promise<void> {
  const safeId = sanitizeId(orderId);
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeId}`);
  }
}

export async function cancelMyOrder(orderId: string): Promise<void> {
  const safeId = sanitizeId(orderId);
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeId}`);
  }
}

export async function requestOrderReturn(
  orderId: string,
  reason: string,
  note: string,
  refundMethod: ReturnRefundMethod
): Promise<string> {
  const safeId = sanitizeId(orderId);
  const requestedAt = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      status: 'return_requested',
      returnReason: reason.trim().slice(0, 120),
      returnNote: note.trim().slice(0, 400),
      returnRefundMethod: refundMethod,
      returnRequestedAt: requestedAt,
      updatedAt: serverTimestamp(),
    });
    return requestedAt;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeId}`);
  }
}
