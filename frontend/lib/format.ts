import type { OrderStatus } from '../types/marketplace';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function calcDiscountPercent(mrp: number, price: number): number {
  if (mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatCountdown(isoTarget?: string, nowMs: number = Date.now()): string {
  if (!isoTarget) return '00:00:00';
  const diff = Math.max(0, new Date(isoTarget).getTime() - nowMs);
  if (diff <= 0) return '00:00:00';
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatFirestoreDate(value: unknown): string {
  if (!value) return 'Just now';
  try {
    if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    const d = new Date(String(value));
    if (Number.isNaN(d.getTime())) return 'Recently';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recently';
  }
}

export const ORDER_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export const RETURN_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'return_requested', label: 'Return Requested' },
  { key: 'return_approved', label: 'Pickup Approved' },
  { key: 'returned', label: 'Returned & Refunded' },
];

export function statusLabel(status: OrderStatus): string {
  switch (status) {
    case 'placed':
      return 'Order Placed';
    case 'confirmed':
      return 'Confirmed';
    case 'shipped':
      return 'Shipped';
    case 'out_for_delivery':
      return 'Out for Delivery';
    case 'delivered':
      return 'Delivered';
    case 'return_requested':
      return 'Return Requested';
    case 'return_approved':
      return 'Return Approved';
    case 'returned':
      return 'Returned & Refunded';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function refundMethodLabel(method?: string): string {
  switch (method) {
    case 'UPI':
      return 'UPI Instant Refund';
    case 'STORE_CREDIT':
      return 'UtsavKart Store Credit';
    case 'ORIGINAL':
    default:
      return 'Original Payment Method';
  }
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function createOrderNumber(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `UK-${stamp}-${rand}`;
}
