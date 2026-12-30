import { createHmac, timingSafeEqual } from 'node:crypto';
import { Router, Request, Response } from 'express';
import {
  CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SeedCoupon,
  calculateOrderPricing,
  checkPincodeServiceability,
} from '../data/catalog.ts';

export const apiRouter = Router();

// Health check
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'utsavkart-rest-api',
    timestamp: new Date().toISOString(),
  });
});

// List categories with product counts
apiRouter.get('/categories', (_req: Request, res: Response) => {
  const counts: Record<string, number> = { All: SEED_PRODUCTS.length };
  for (const p of SEED_PRODUCTS) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  res.json({ categories: CATEGORIES, counts, total: SEED_PRODUCTS.length });
});

// List & filter products (REST catalog endpoint)
apiRouter.get('/products', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || 'All').trim();
  const brand = String(req.query.brand || '').trim();
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || 10000000);
  const minRating = Number(req.query.minRating || 0);
  const inStock = req.query.inStock === 'true';
  const sort = String(req.query.sort || 'featured');

  let results = SEED_PRODUCTS.filter((p) => {
    if (category && category !== 'All' && p.category !== category) return false;
    if (brand && p.brand !== brand) return false;
    if (p.price < minPrice || p.price > maxPrice) return false;
    if (p.ratingAvg < minRating) return false;
    if (inStock && p.stock <= 0) return false;
    if (q) {
      const hay = `${p.title} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  if (sort === 'price_asc') results = [...results].sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') results = [...results].sort((a, b) => b.price - a.price);
  else if (sort === 'rating') results = [...results].sort((a, b) => b.ratingAvg - a.ratingAvg);
  else if (sort === 'discount') {
    results = [...results].sort(
      (a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp
    );
  }

  res.json({ total: results.length, products: results });
});

// Single product by ID
apiRouter.get('/products/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    res.status(400).json({ error: 'Invalid product ID format.' });
    return;
  }
  const product = SEED_PRODUCTS.find((p) => p.id === id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product });
});

// Flash deals endpoint
apiRouter.get('/deals/flash', (_req: Request, res: Response) => {
  const deals = SEED_PRODUCTS.filter((p) => p.isFlashDeal);
  res.json({ total: deals.length, deals });
});

// Pincode delivery serviceability check
apiRouter.get('/pincode/:code', (req: Request, res: Response) => {
  const code = String(req.params.code || '').trim();
  const result = checkPincodeServiceability(code);
  if (!result.valid) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

// List active coupons
apiRouter.get('/coupons', (_req: Request, res: Response) => {
  res.json({ coupons: SEED_COUPONS.filter((c) => c.active) });
});

// Validate a coupon against cart subtotal
apiRouter.post('/coupons/validate', (req: Request, res: Response) => {
  const rawCode = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Math.max(0, Number(req.body?.subtotal || 0));
  const customCoupons: SeedCoupon[] = Array.isArray(req.body?.availableCoupons)
    ? req.body.availableCoupons
    : SEED_COUPONS;

  if (!/^[A-Z0-9]{3,24}$/.test(rawCode)) {
    res.status(400).json({ valid: false, message: 'Enter a valid alphanumeric coupon code.' });
    return;
  }

  const coupon = customCoupons.find((c) => c.code === rawCode);
  if (!coupon) {
    res.status(404).json({ valid: false, message: `Coupon "${rawCode}" was not found.` });
    return;
  }
  if (!coupon.active) {
    res.status(400).json({ valid: false, message: `Coupon "${rawCode}" is no longer active.` });
    return;
  }
  if (subtotal < coupon.minCartValue) {
    res.status(400).json({
      valid: false,
      message: `Minimum order value of ₹${coupon.minCartValue.toLocaleString('en-IN')} required for ${coupon.code}.`,
    });
    return;
  }

  const discount =
    coupon.discountType === 'percent'
      ? Math.min(coupon.maxDiscount || Infinity, Math.round((subtotal * coupon.value) / 100))
      : Math.min(coupon.maxDiscount || coupon.value, coupon.value);

  res.json({
    valid: true,
    coupon,
    discount,
    message: `Applied ${coupon.code} — you saved ₹${discount.toLocaleString('en-IN')}.`,
  });
});

// Calculate authoritative checkout pricing breakdown
apiRouter.post('/pricing/calculate', (req: Request, res: Response) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const couponCode = String(req.body?.couponCode || '').trim().toUpperCase();
  const pincode = String(req.body?.pincode || '').trim();
  const availableCoupons: SeedCoupon[] = Array.isArray(req.body?.availableCoupons)
    ? req.body.availableCoupons
    : SEED_COUPONS;

  const coupon = couponCode
    ? availableCoupons.find((c) => c.code === couponCode) || null
    : null;

  const breakdown = calculateOrderPricing(items, coupon, pincode || undefined);
  res.json({ breakdown });
});

// ---- Razorpay (test mode) ----
// Create a Razorpay order for the amount calculated on the server
apiRouter.post('/payments/razorpay/order', async (req: Request, res: Response) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    res.status(500).json({ message: 'Payment gateway is not configured.' });
    return;
  }
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const couponCode = String(req.body?.couponCode || '').trim().toUpperCase();
  const coupon = couponCode ? SEED_COUPONS.find((c) => c.code === couponCode) || null : null;
  const breakdown = calculateOrderPricing(items, coupon, String(req.body?.pincode || '') || undefined);
  const amount = Math.round(Number(breakdown.totalAmount) * 100);
  if (!items.length || !Number.isFinite(amount) || amount < 100) {
    res.status(400).json({ message: 'Invalid order amount.' });
    return;
  }
  const rzp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64'),
    },
    body: JSON.stringify({ amount, currency: 'INR', receipt: `rcpt_${Date.now()}` }),
  });
  const data: any = await rzp.json();
  if (!rzp.ok) {
    res.status(502).json({ message: data?.error?.description || 'Could not create payment order.' });
    return;
  }
  res.json({ keyId, orderId: data.id, amount: data.amount, currency: data.currency });
});

// Check the signature Razorpay returns after a successful payment
apiRouter.post('/payments/razorpay/verify', (req: Request, res: Response) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
  if (!keySecret || !orderId || !paymentId || !signature) {
    res.status(400).json({ verified: false, message: 'Missing payment details.' });
    return;
  }
  const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  const ok = a.length === b.length && timingSafeEqual(a, b);
  res.status(ok ? 200 : 400).json({ verified: ok });
});