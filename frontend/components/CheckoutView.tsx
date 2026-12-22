import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiClient } from '../lib/api';
import { createOrderNumber, formatINR } from '../lib/format';
import { fetchUserProfile, placeOrder, saveUserProfile } from '../lib/firestoreService';
import {
  PHONE_REGEX,
  PINCODE_REGEX,
  PricingBreakdown,
  UPI_REGEX,
} from '../types/marketplace';
import { ProductMedia } from './ProductMedia';

export function CheckoutView() {
  const {
    user,
    signIn,
    cart,
    coupons,
    appliedCoupon,
    clearCart,
    setActiveView,
    lastOrder,
    setLastOrder,
    pushToast,
  } = useApp();

  const [fullName, setFullName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD' | 'CARD'>('UPI');
  const [upiId, setUpiId] = useState('');
  const [cardLast4, setCardLast4] = useState('');

  const [pricing, setPricing] = useState<PricingBreakdown | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  // Hydrate saved address when user signs in
  useEffect(() => {
    if (!user) return;
    setFullName((prev) => prev || user.displayName || '');
    void fetchUserProfile(user.uid)
      .then((profile) => {
        const first = profile?.addresses?.[0];
        if (first) {
          setFullName(first.fullName);
          setPhone(first.phone);
          setLine1(first.line1);
          setCity(first.city);
          setStateName(first.state);
          setPincode(first.pincode);
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    let active = true;
    void apiClient
      .calculatePricing(cart, appliedCoupon?.code || null, pincode || undefined, coupons)
      .then((b) => {
        if (active) setPricing(b);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cart, appliedCoupon, pincode, coupons]);

  if (confirmed && lastOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-14">
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            Order Confirmed
          </p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#18181B]">
            Thank you for shopping with G Kart
          </h1>
          <p className="mt-2 text-sm text-[#52525B]">
            Order <span className="font-mono font-semibold text-[#18181B]">{lastOrder.orderNumber}</span>{' '}
            is placed and scheduled for delivery{' '}
            <strong className="text-[#18181B]">{lastOrder.estimatedDelivery}</strong>.
          </p>

          <div className="mt-6 bg-[#FAF9F7] border border-[#E5E2DC] rounded-xl p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-[#52525B]">Payment Method</span>
              <span className="font-semibold text-[#18181B]">
                {lastOrder.paymentMethod}
                {lastOrder.paymentRef ? ` · ${lastOrder.paymentRef}` : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52525B]">Deliver To</span>
              <span className="font-medium text-[#18181B] text-right">
                {lastOrder.shippingAddress.city}, {lastOrder.shippingAddress.pincode}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5E2DC]">
              <span className="font-bold text-[#18181B]">Total Payable</span>
              <span className="font-mono font-bold text-[#18181B] tabular-nums">
                {formatINR(lastOrder.totalAmount)}
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="px-6 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="px-6 py-2.5 bg-white border border-[#E5E2DC] hover:border-[#18181B] text-[#18181B] text-sm font-semibold rounded-lg cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-[#18181B]">
          Your bag is empty
        </h2>
        <p className="mt-2 text-sm text-[#52525B]">
          Add items from the storefront before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => setActiveView('home')}
          className="mt-6 px-6 py-2.5 bg-[#E66A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Browse Marketplace
        </button>
      </div>
    );
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user) {
      await signIn();
      return;
    }

    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      setFormError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (line1.trim().length < 6 || city.trim().length < 2 || stateName.trim().length < 2) {
      setFormError('Complete your street address, city, and state.');
      return;
    }
    if (!PINCODE_REGEX.test(pincode.trim())) {
      setFormError('Enter a valid 6-digit Indian pincode.');
      return;
    }
    if (paymentMethod === 'UPI' && !UPI_REGEX.test(upiId.trim())) {
      setFormError('Enter a valid UPI ID (e.g. name@oksbi).');
      return;
    }

    setSubmitting(true);
    try {
      const authoritative = await apiClient.calculatePricing(
        cart,
        appliedCoupon?.code || null,
        pincode.trim(),
        coupons
      );

      const addressPayload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      };

      const orderPayload = {
        orderNumber: createOrderNumber(),
        ownerId: user.uid,
        customerName: addressPayload.fullName,
        customerEmail: user.email || '',
        shippingAddress: addressPayload,
        items: cart.map((c) => ({
          productId: c.productId,
          title: c.title,
          brand: c.brand || 'UtsavKart',
          price: c.price,
          mrp: c.mrp,
          quantity: c.quantity,
          imageUrl: c.imageUrl || '',
        })),
        paymentMethod,
        paymentRef:
          paymentMethod === 'UPI'
            ? upiId.trim()
            : paymentMethod === 'CARD'
            ? `Card ending ${cardLast4.replace(/\D/g, '').slice(-4) || '4242'}`
            : 'Pay on Delivery',
        couponCode: authoritative.couponApplied || undefined,
        subtotal: authoritative.subtotal,
        mrpSavings: authoritative.mrpSavings,
        couponDiscount: authoritative.couponDiscount,
        deliveryFee: authoritative.deliveryFee,
        totalAmount: authoritative.totalAmount,
        status: 'placed' as const,
        estimatedDelivery: authoritative.estimatedDelivery,
      };

      const orderId = await placeOrder(orderPayload);

      if (saveAddress) {
        await saveUserProfile({
          ownerId: user.uid,
          displayName: user.displayName || addressPayload.fullName,
          email: user.email || '',
          phone: addressPayload.phone,
          addresses: [{ id: 'primary', ...addressPayload }],
        }).catch(() => {});
      }

      setLastOrder({ id: orderId, ...orderPayload });
      await clearCart();
      setConfirmed(true);
      pushToast('success', `Order ${orderPayload.orderNumber} placed!`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }  catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-8">
      <button
        type="button"
        onClick={() => setActiveView('home')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#52525B] hover:text-[#18181B] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Shopping
      </button>

      <h1 className="font-display text-2xl md:text-3xl font-bold text-[#18181B] mb-6">
        Checkout
      </h1>

      {!user && (
        <div className="mb-6 bg-[#141416] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-base font-bold">
              Sign in to complete your order
            </p>
            <p className="text-xs text-white/75 mt-0.5">
              Your shopping bag is preserved and links automatically to your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signIn()}
            className="px-5 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              1. Delivery Address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm font-mono outline-none focus:border-[#E66A00]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1">Street Address / Flat / Landmark</label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="House No. 42, Indiranagar 12th Main"
                className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">State</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#18181B] mb-1">Pincode</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="560038"
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm font-mono outline-none focus:border-[#E66A00]"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#52525B] cursor-pointer">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="accent-[#E66A00]"
              />
              Save this address to my account for faster checkout
            </label>
          </div>

          {/* Payment Methods */}
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              2. Payment Method
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'UPI' as const, label: 'UPI', icon: Smartphone },
                { key: 'COD' as const, label: 'Cash on Delivery', icon: Wallet },
                { key: 'CARD' as const, label: 'Card (Demo)', icon: CreditCard },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPaymentMethod(opt.key)}
                    className={`p-3.5 rounded-lg border text-xs font-semibold flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#E66A00] bg-[#E66A00]/5 text-[#18181B]'
                        : 'border-[#E5E2DC] text-[#52525B] hover:border-[#18181B]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#E66A00]' : ''}`} />
                    <span className="text-center">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'UPI' && (
              <div className="pt-2 space-y-2">
                <label className="block text-xs font-semibold text-[#18181B]">
                  Enter UPI ID (Google Pay, PhonePe, Paytm, BHIM)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@oksbi"
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm font-mono outline-none focus:border-[#E66A00]"
                />
                <p className="text-xs text-[#71717A]">
                  Demo checkout: no real money will be charged.
                </p>
              </div>
            )}

            {paymentMethod === 'COD' && (
              <p className="pt-2 text-xs text-[#52525B]">
                Pay with cash or UPI QR at your doorstep when your package arrives.
              </p>
            )}

            {paymentMethod === 'CARD' && (
              <div className="pt-2 space-y-2">
                <label className="block text-xs font-semibold text-[#18181B]">
                  Last 4 digits (Demo Reference)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4242"
                  className="w-full px-3 py-2.5 border border-[#E5E2DC] rounded-lg text-sm font-mono outline-none focus:border-[#E66A00]"
                />
                <p className="text-xs text-[#71717A]">
                  Simulated card payment — never enter real card numbers.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-xl p-6 lg:sticky lg:top-24 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#18181B]">
            Order Summary
          </h2>

          <div className="divide-y divide-[#F0EDE7] max-h-64 overflow-y-auto">
            {cart.map((item) => (
              <div key={item.productId} className="py-3 flex items-center gap-3">
                <div className="w-12 h-12 rounded-md overflow-hidden bg-[#EFECE6] shrink-0">
                  <ProductMedia src={item.imageUrl} alt={item.title} brand={item.brand} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#18181B] truncate">{item.title}</p>
                  <p className="text-xs text-[#71717A]">Qty: {item.quantity}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#18181B] tabular-nums">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {pricing && (
            <dl className="space-y-2 pt-3 border-t border-[#E5E2DC] text-sm">
              <div className="flex justify-between text-[#52525B]">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatINR(pricing.subtotal)}</dd>
              </div>
              {pricing.mrpSavings > 0 && (
                <div className="flex justify-between text-[#15803D] text-xs">
                  <dt>MRP Savings</dt>
                  <dd className="font-mono tabular-nums">−{formatINR(pricing.mrpSavings)}</dd>
                </div>
              )}
              {pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <dt>Coupon ({pricing.couponApplied})</dt>
                  <dd className="font-mono tabular-nums">−{formatINR(pricing.couponDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <dt>Delivery ({pricing.estimatedDelivery})</dt>
                <dd className="font-mono tabular-nums">
                  {pricing.deliveryFee === 0 ? 'FREE' : formatINR(pricing.deliveryFee)}
                </dd>
              </div>
              <div className="pt-3 border-t border-[#E5E2DC] flex justify-between font-bold text-[#18181B] text-base">
                <dt>Total Payable</dt>
                <dd className="font-mono tabular-nums">{formatINR(pricing.totalAmount)}</dd>
              </div>
            </dl>
          )}

          {formError && (
            <p className="text-xs font-medium text-red-600">{formError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#E66A00] hover:bg-[#C85A00] disabled:bg-[#D4D4D8] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            {user
              ? submitting
                ? 'Placing Order...'
                : `Place Order · ${formatINR(pricing?.totalAmount ?? 0)}`
              : 'Sign In & Place Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
