import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Package, RotateCcw, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadInvoice } from '../lib/pdf';
import {
  cancelMyOrder,
  fetchMyOrders,
  requestOrderReturn,
} from '../lib/firestoreService';
import {
  ORDER_STEPS,
  RETURN_STEPS,
  formatFirestoreDate,
  formatINR,
  refundMethodLabel,
  statusLabel,
} from '../lib/format';
import {
  RETURN_REASONS,
  ReturnRefundMethod,
  type Order,
} from '../types/marketplace';
import { ProductMedia } from './ProductMedia';

export function OrdersView() {
  const { user, signIn, setActiveView, pushToast } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  // Return request state
  const [returningOrderId, setReturningOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState<string>(RETURN_REASONS[0]);
  const [returnNote, setReturnNote] = useState('');
  const [refundMethod, setRefundMethod] = useState<ReturnRefundMethod>('ORIGINAL');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await fetchMyOrders(user.uid);
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleCancel = async (orderId: string) => {
    try {
      await cancelMyOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
      pushToast('info', 'Order cancelled.');
    } catch {
      pushToast('error', 'Could not cancel this order.');
    }
  };

  const openReturnForm = (orderId: string) => {
    setReturningOrderId(orderId);
    setReturnReason(RETURN_REASONS[0]);
    setReturnNote('');
    setRefundMethod('ORIGINAL');
  };

  const handleSubmitReturn = async (e: React.FormEvent, orderId: string) => {
    e.preventDefault();
    setSubmittingReturn(true);
    try {
      const requestedAt = await requestOrderReturn(
        orderId,
        returnReason,
        returnNote,
        refundMethod
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'return_requested',
                returnReason,
                returnNote: returnNote.trim(),
                returnRefundMethod: refundMethod,
                returnRequestedAt: requestedAt,
              }
            : o
        )
      );
      setReturningOrderId(null);
      pushToast('success', 'Return request submitted. Pickup details will follow shortly.');
    } catch {
      pushToast('error', 'Could not submit return request.');
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8">
          <Package className="w-10 h-10 text-[#E66A00] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#18181B]">
            Your Orders &amp; Returns
          </h1>
          <p className="mt-2 text-sm text-[#52525B]">
            Sign in with Google to track shipments, request 7-day easy returns, and manage cancellations.
          </p>
          <button
            type="button"
            onClick={() => void signIn()}
            className="mt-6 px-6 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-8 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E2DC]">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#18181B]">
            My Orders &amp; Returns
          </h1>
          <p className="text-sm text-[#52525B] mt-1">
            Signed in as {user.displayName} · {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('home')}
          className="text-sm font-semibold text-[#E66A00] hover:underline cursor-pointer"
        >
          Shop More
        </button>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 bg-white border border-[#E5E2DC] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 bg-white border border-[#E5E2DC] rounded-xl py-16 px-6 text-center">
          <Package className="w-10 h-10 text-[#D4D4D8] mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-[#18181B]">
            No orders yet
          </h2>
          <p className="mt-1 text-sm text-[#52525B]">
            Once you check out, your live shipment and return tracker will appear here.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="mt-5 px-5 py-2.5 bg-[#E66A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {orders.map((order) => {
            const isCancelled = order.status === 'cancelled';
            const isReturnFlow =
              order.status === 'return_requested' ||
              order.status === 'return_approved' ||
              order.status === 'returned';
            const activeDeliveryIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
            const activeReturnIdx = RETURN_STEPS.findIndex((s) => s.key === order.status);

            return (
              <article
                key={order.id}
                className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden"
              >
                <div className="px-6 py-4 bg-[#FAF9F7] border-b border-[#E5E2DC] flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-[#52525B]">
                    <span>
                      Order <strong className="font-mono text-[#18181B]">{order.orderNumber}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFirestoreDate(order.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{order.paymentMethod}</span>
                    <span aria-hidden="true">·</span>
                    <strong className="font-mono text-[#18181B] tabular-nums">
                      {formatINR(order.totalAmount)}
                    </strong>
                  </div>

                  <span
                    className={`font-semibold ${
                      isCancelled
                        ? 'text-red-600'
                        : order.status === 'delivered' || order.status === 'returned'
                        ? 'text-[#15803D]'
                        : 'text-[#E66A00]'
                    }`}
                  >
                    {statusLabel(order.status)}
                  </span>
                </div>

                {/* Items */}
                <div className="p-6 divide-y divide-[#F0EDE7]">
                  {order.items.map((item, idx) => (
                    <div key={`${order.id}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#EFECE6] shrink-0">
                        <ProductMedia src={item.imageUrl} alt={item.title} brand={item.brand} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#18181B] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#52525B]">
                          Qty {item.quantity} · {formatINR(item.price)} each
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#18181B] tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Tracker & Actions */}
                <div className="px-6 py-4 border-t border-[#E5E2DC] bg-[#FAF9F7]">
                  {isCancelled ? (
                    <div className="flex items-center gap-2 text-xs text-red-600 font-medium">
                      <XCircle className="w-4 h-4" />
                      This order has been cancelled.
                    </div>
                  ) : isReturnFlow ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2">
                        {RETURN_STEPS.map((step, idx) => {
                          const done = idx <= activeReturnIdx;
                          return (
                            <div key={step.key} className="text-center">
                              <div className="flex items-center justify-center mb-1.5">
                                <RotateCcw
                                  className={`w-4 h-4 ${
                                    done ? 'text-[#E66A00]' : 'text-[#D4D4D8]'
                                  }`}
                                />
                              </div>
                              <p
                                className={`text-[11px] font-medium ${
                                  done ? 'text-[#18181B]' : 'text-[#71717A]'
                                }`}
                              >
                                {step.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                      <div className="bg-white border border-[#E5E2DC] rounded-lg p-3.5 text-xs space-y-1 text-[#52525B]">
                        <p>
                          <strong className="text-[#18181B]">Return reason:</strong>{' '}
                          {order.returnReason || 'Requested by customer'}
                        </p>
                        <p>
                          <strong className="text-[#18181B]">Refund to:</strong>{' '}
                          {refundMethodLabel(order.returnRefundMethod)}
                        </p>
                        {order.returnNote && (
                          <p>
                            <strong className="text-[#18181B]">Note:</strong> {order.returnNote}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-2">
                      {ORDER_STEPS.map((step, idx) => {
                        const done = idx <= activeDeliveryIdx;
                        return (
                          <div key={step.key} className="text-center">
                            <div className="flex items-center justify-center mb-1.5">
                              <CheckCircle2
                                className={`w-4 h-4 ${
                                  done ? 'text-[#15803D]' : 'text-[#D4D4D8]'
                                }`}
                              />
                            </div>
                            <p
                              className={`text-[11px] font-medium ${
                                done ? 'text-[#18181B]' : 'text-[#71717A]'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Return Request Form */}
                  {returningOrderId === order.id && (
                    <form
                      onSubmit={(e) => void handleSubmitReturn(e, order.id)}
                      className="mt-4 bg-white border border-[#E5E2DC] rounded-xl p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-[#18181B]">
                          Request Return for Order {order.orderNumber}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setReturningOrderId(null)}
                          className="text-xs font-medium text-[#52525B] hover:text-[#18181B] cursor-pointer"
                        >
                          Close
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#18181B] mb-1">
                            Reason for Return
                          </label>
                          <select
                            value={returnReason}
                            onChange={(e) => setReturnReason(e.target.value)}
                            className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm bg-[#FAF9F7] outline-none focus:border-[#E66A00]"
                          >
                            {RETURN_REASONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#18181B] mb-1">
                            Preferred Refund Method
                          </label>
                          <select
                            value={refundMethod}
                            onChange={(e) => setRefundMethod(e.target.value as ReturnRefundMethod)}
                            className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm bg-[#FAF9F7] outline-none focus:border-[#E66A00]"
                          >
                            <option value="ORIGINAL">Original Payment Method</option>
                            <option value="UPI">UPI Instant Refund</option>
                            <option value="STORE_CREDIT">UtsavKart Store Credit</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#18181B] mb-1">
                          Additional Details (Optional)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={400}
                          value={returnNote}
                          onChange={(e) => setReturnNote(e.target.value)}
                          placeholder="Describe the issue or preferred pickup timing..."
                          className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={submittingReturn}
                          className="px-5 py-2 bg-[#E66A00] hover:bg-[#C85A00] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          {submittingReturn ? 'Submitting...' : 'Submit Return Request'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReturningOrderId(null)}
                          className="px-4 py-2 bg-[#F3F2EE] text-[#18181B] text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="mt-4 pt-3 border-t border-[#E5E2DC] flex flex-wrap items-center justify-between gap-3 text-xs text-[#52525B]">
                    <span>
                      Deliver to: {order.shippingAddress.line1}, {order.shippingAddress.city} —{' '}
                      <span className="font-mono">{order.shippingAddress.pincode}</span>
                    </span>

                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => void downloadInvoice(order)}
                        className="text-[#E66A00] hover:underline font-semibold cursor-pointer"
                      >
                        Download Invoice (PDF)
                      </button>
                      {(order.status === 'placed' || order.status === 'confirmed') && (
                        <button
                          type="button"
                          onClick={() => void handleCancel(order.id)}
                          className="text-red-600 hover:underline font-semibold cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                      {order.status === 'delivered' && returningOrderId !== order.id && (
                        <button
                          type="button"
                          onClick={() => openReturnForm(order.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#141416] hover:bg-[#E66A00] text-white font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Return Item
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
