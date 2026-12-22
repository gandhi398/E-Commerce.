import type {
  CartItem,
  Coupon,
  PincodeResult,
  PricingBreakdown,
  Product,
} from '../types/marketplace';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const apiClient = {
  async getCatalogFallback(): Promise<Product[]> {
    const data = await requestJson<{ products: Product[] }>('/api/products');
    return data.products;
  },

  async searchProducts(params: {
    q?: string;
    category?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    inStock?: boolean;
    sort?: string;
  }): Promise<Product[]> {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.category && params.category !== 'All') sp.set('category', params.category);
    if (params.brand) sp.set('brand', params.brand);
    if (params.minPrice) sp.set('minPrice', String(params.minPrice));
    if (params.maxPrice) sp.set('maxPrice', String(params.maxPrice));
    if (params.minRating) sp.set('minRating', String(params.minRating));
    if (params.inStock) sp.set('inStock', 'true');
    if (params.sort) sp.set('sort', params.sort);
    const data = await requestJson<{ products: Product[] }>(`/api/products?${sp.toString()}`);
    return data.products;
  },

  async checkPincode(code: string): Promise<PincodeResult> {
    const res = await fetch(`/api/pincode/${encodeURIComponent(code.trim())}`);
    return (await res.json()) as PincodeResult;
  },

  async getCouponsFallback(): Promise<Coupon[]> {
    const data = await requestJson<{ coupons: Coupon[] }>('/api/coupons');
    return data.coupons;
  },

  async validateCoupon(
    code: string,
    subtotal: number,
    availableCoupons: Coupon[]
  ): Promise<{ valid: boolean; coupon?: Coupon; discount?: number; message: string }> {
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal, availableCoupons }),
    });
    return res.json();
  },

  async calculatePricing(
    items: CartItem[],
    couponCode: string | null,
    pincode: string | undefined,
    availableCoupons: Coupon[]
  ): Promise<PricingBreakdown> {
    const data = await requestJson<{ breakdown: PricingBreakdown }>('/api/pricing/calculate', {
      method: 'POST',
      body: JSON.stringify({
        items: items.map((i) => ({
          productId: i.productId,
          price: i.price,
          mrp: i.mrp,
          quantity: i.quantity,
        })),
        couponCode: couponCode || '',
        pincode: pincode || '',
        availableCoupons,
      }),
    });
    return data.breakdown;
  },
};
