import React, { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiClient } from '../lib/api';
import { formatINR } from '../lib/format';
import type { PricingBreakdown } from '../types/marketplace';
import { ProductMedia } from './ProductMedia';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    coupons,
    appliedCoupon,
    setAppliedCoupon,
    setActiveView,
    pushToast,
  } = useApp();

  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [pricing, setPricing] = useState<PricingBreakdown | null>(null);

  useEffect(() => {
    if (!cartOpen && cart.length === 0) return;
    let active = true;
    void apiClient
      .calculatePricing(cart, appliedCoupon?.code || null, undefined, coupons)
      .then((b) => {
        if (active) setPricing(b);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cart, cartOpen, appliedCoupon, coupons]);

  if (!cartOpen) return null;

  const subtotal =
    pricing?.subtotal ??
    cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponCodeInput.trim().toUpperCase();
    if (!code) return;
    try {
      const res = await apiClient.validateCoupon(code, subtotal, coupons);
      if (res.valid && res.coupon) {
        setAppliedCoupon(res.coupon);
        setCouponCodeInput('');
        pushToast('success', res.message);
      } else {
        setCouponError(res.message);
      }
    } catch {
      setCouponError('Unable to validate coupon code.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="px-6 py-4 bg-[#141416] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F59E0B]" />
            <h2 className="font-display text-lg font-bold">
              Shopping Bag <span className="font-mono text-sm font-normal text-white/70">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-1.5 hover:bg-white/15 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="w-12 h-12 text-[#D4D4D8] mb-3" />
            <h3 className="font-display text-lg font-bold text-[#18181B]">
              Your bag is empty
            </h3>
            <p className="mt-1 text-sm text-[#52525B]">
              Explore festive flash deals and add items to get started.
            </p>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                setActiveView('home');
              }}
              className="mt-6 px-5 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            {/* Free delivery indicator */}
            {pricing && (
              <div className="px-6 py-2.5 bg-[#FAF9F7] border-b border-[#E5E2DC] text-xs">
                {pricing.freeDeliveryUnlocked ? (
                  <p className="text-[#15803D] font-semibold">
                    Unlocked free express delivery on this order.
                  </p>
                ) : (
                  <p className="text-[#52525B]">
                    Add{' '}
                    <span className="font-mono font-semibold text-[#18181B]">
                      {formatINR(pricing.amountToFreeDelivery)}
                    </span>{' '}
                    more for free delivery.
                  </p>
                )}
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#F0EDE7] px-6">
              {cart.map((item) => (
                <div key={item.productId} className="py-4 flex gap-4">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#EFECE6] shrink-0">
                    <ProductMedia
                      src={item.imageUrl}
                      alt={item.title}
                      brand={item.brand}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#18181B] line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-sm font-semibold text-[#18181B] tabular-nums">
                        {formatINR(item.price)}
                      </span>
                      {item.mrp > item.price && (
                        <span className="font-mono text-xs text-[#71717A] line-through tabular-nums">
                          {formatINR(item.mrp)}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E5E2DC] rounded-lg">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => void updateCartQty(item.productId, item.quantity - 1)}
                          className="p-1.5 hover:bg-[#F7F6F3] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => void updateCartQty(item.productId, item.quantity + 1)}
                          className="p-1.5 hover:bg-[#F7F6F3] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => void removeFromCart(item.productId)}
                        className="p-1.5 text-[#71717A] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon & Totals */}
            <div className="border-t border-[#E5E2DC] p-6 bg-[#FAF9F7] space-y-4">
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-white border border-[#15803D]/30 rounded-lg px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#15803D] font-semibold">
                    <Tag className="w-3.5 h-3.5" />
                    <span className="font-mono">{appliedCoupon.code}</span> applied
                  </span>
                  <button
                    type="button"
                    onClick={() => setAppliedCoupon(null)}
                    className="text-[#52525B] hover:text-red-600 font-medium cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCodeInput}
                      onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                      placeholder="Coupon code (e.g. FESTIVE10)"
                      className="flex-1 px-3 py-2 bg-white border border-[#E5E2DC] rounded-lg text-xs font-mono outline-none focus:border-[#E66A00]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#141416] hover:bg-[#E66A00] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && (
                    <p className="text-xs text-red-600">{couponError}</p>
                  )}
                </form>
              )}

              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#52525B]">
                  <dt>Subtotal</dt>
                  <dd className="font-mono tabular-nums">{formatINR(subtotal)}</dd>
                </div>
                {pricing && pricing.mrpSavings > 0 && (
                  <div className="flex justify-between text-[#15803D] text-xs">
                    <dt>MRP Savings</dt>
                    <dd className="font-mono tabular-nums">−{formatINR(pricing.mrpSavings)}</dd>
                  </div>
                )}
                {pricing && pricing.couponDiscount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <dt>Coupon Discount</dt>
                    <dd className="font-mono tabular-nums">−{formatINR(pricing.couponDiscount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-[#52525B]">
                  <dt>Delivery</dt>
                  <dd className="font-mono tabular-nums">
                    {pricing?.deliveryFee === 0 ? 'FREE' : formatINR(pricing?.deliveryFee ?? 79)}
                  </dd>
                </div>
                <div className="pt-2 border-t border-[#E5E2DC] flex justify-between font-bold text-[#18181B]">
                  <dt>Total Payable</dt>
                  <dd className="font-mono text-base tabular-nums">
                    {formatINR(pricing?.totalAmount ?? subtotal)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  setActiveView('checkout');
                }}
                className="w-full py-3 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
