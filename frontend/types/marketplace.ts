export type ProductCategory =
  | 'Electronics'
  | 'Audio'
  | 'Fashion'
  | 'Watches'
  | 'Home & Decor'
  | 'Cameras'
  | 'Beauty';

export const ALL_CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Audio',
  'Fashion',
  'Watches',
  'Home & Decor',
  'Cameras',
  'Electronics',
  'Beauty',
];

export const ADMIN_EMAIL = 'gandhiramakrishnan398@gmail.com';

export interface Product {
  id: string;
  sku: string;
  title: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: number;
  mrp: number;
  stock: number;
  ratingAvg: number;
  reviewCount: number;
  imageUrl: string;
  fallbackTone?: string;
  sellerName: string;
  warranty?: string;
  highlights?: string[];
  specs?: Record<string, string>;
  isFlashDeal: boolean;
  flashDealEndsAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  authorId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt?: unknown;
}

export interface Question {
  id: string;
  productId: string;
  askerId: string;
  askerName: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  value: number;
  minCartValue: number;
  maxDiscount: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  phone?: string;
  addresses: SavedAddress[];
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  title: string;
  brand?: string;
  price: number;
  mrp: number;
  imageUrl?: string;
  quantity: number;
  updatedAt?: unknown;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'return_requested'
  | 'return_approved'
  | 'returned'
  | 'cancelled';

export type ReturnRefundMethod = 'ORIGINAL' | 'UPI' | 'STORE_CREDIT';

export const RETURN_REASONS = [
  'Damaged or defective product',
  'Wrong item or size delivered',
  'Product not as described',
  'Missing parts or accessories',
  'Quality did not meet expectations',
  'Changed mind / no longer needed',
] as const;

export interface OrderLineItem {
  productId: string;
  title: string;
  brand: string;
  price: number;
  mrp: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  ownerId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: Omit<SavedAddress, 'id'>;
  items: OrderLineItem[];
  paymentMethod: 'UPI' | 'COD' | 'CARD';
  paymentRef?: string;
  couponCode?: string;
  subtotal: number;
  mrpSavings: number;
  couponDiscount: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  returnReason?: string;
  returnNote?: string;
  returnRefundMethod?: ReturnRefundMethod;
  returnRequestedAt?: string;
  estimatedDelivery: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PincodeResult {
  valid: boolean;
  serviceable: boolean;
  pincode: string;
  city?: string;
  state?: string;
  estimatedDays?: number;
  estimatedDate?: string;
  codAvailable?: boolean;
  freeDeliveryAbove?: number;
  expressAvailable?: boolean;
  message: string;
}

export interface PricingBreakdown {
  mrpTotal: number;
  subtotal: number;
  mrpSavings: number;
  couponDiscount: number;
  couponApplied: string | null;
  couponError: string | null;
  deliveryFee: number;
  freeDeliveryUnlocked: boolean;
  amountToFreeDelivery: number;
  totalAmount: number;
  estimatedDelivery: string;
}

export type ActiveView = 'home' | 'product' | 'checkout' | 'orders' | 'admin';

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'info';
  text: string;
}

export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const PHONE_REGEX = /^[6-9][0-9]{9}$/;
export const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,32}$/;
export const SKU_REGEX = /^[a-zA-Z0-9_-]+$/;
export const COUPON_CODE_REGEX = /^[A-Z0-9]+$/;
