declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: (r: any) => void) => void };
  }
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Payment failed: could not load Razorpay.'));
    document.body.appendChild(script);
  });
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error('Payment failed: ' + (data?.message || res.status));
  return data as T;
}

/** Opens Razorpay test checkout. Resolves with the payment id once the signature is verified. */
export async function payWithRazorpay(input: {
  items: { productId: string; price: number; mrp: number; quantity: number }[];
  couponCode?: string;
  pincode: string;
  name: string;
  email: string;
  phone: string;
}): Promise<string> {
  await loadScript();
  const order = await post<{ keyId: string; orderId: string; amount: number; currency: string }>(
    '/api/payments/razorpay/order',
    { items: input.items, couponCode: input.couponCode || '', pincode: input.pincode }
  );

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay!({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: 'G Kart',
      description: 'Test payment',
      prefill: { name: input.name, email: input.email, contact: input.phone },
      theme: { color: '#E66A00' },
      method: { netbanking: true, card: true, wallet: true, upi: false, emi: false, paylater: false },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        try {
          await post('/api/payments/razorpay/verify', r);
          resolve(r.razorpay_payment_id);
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => reject(new Error('Payment cancelled. Your order was not placed.')) },
    });
    checkout.on('payment.failed', (r: any) => reject(new Error('Payment failed: ' + (r?.error?.description || 'please try again.'))));
    checkout.open();
  });
}