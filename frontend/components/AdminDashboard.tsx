import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { downloadInventoryReport, downloadOrdersReport, downloadSalesReport } from '../lib/pdf';
import {
  AlertTriangle,
  Database,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  fetchAllOrdersAdmin,
  removeCoupon,
  removeProduct,
  saveCoupon,
  saveProduct,
  seedCatalogFromBackend,
  updateOrderStatusAdmin,
} from '../lib/firestoreService';
import {
  formatFirestoreDate,
  formatINR,
  refundMethodLabel,
  sanitizeId,
} from '../lib/format';
import {
  ALL_CATEGORIES,
  COUPON_CODE_REGEX,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  SKU_REGEX,
} from '../types/marketplace';

type AdminTab = 'inventory' | 'orders' | 'coupons';
const INV_PAGE_SIZE = 25;

export function AdminDashboard() {
  const {
    user,
    isAdmin,
    signIn,
    products,
    usingSeedFallback,
    refreshProducts,
    coupons,
    refreshCoupons,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('inventory');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderFilter, setOrderFilter] = useState<'all' | 'returns' | 'active'>('all');
  const [seeding, setSeeding] = useState(false);

  // Inventory filters & pagination
  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState<'All' | ProductCategory>('All');
  const [invPage, setInvPage] = useState(1);

  // Product form
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [showProdForm, setShowProdForm] = useState(false);
  const [prodSku, setProdSku] = useState('');
  const [prodTitle, setProdTitle] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCat, setProdCat] = useState<ProductCategory>('Electronics');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodMrp, setProdMrp] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodSeller, setProdSeller] = useState('UtsavKart Assured');
  const [prodFlash, setProdFlash] = useState(false);
  const [prodImage, setProdImage] = useState('');

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponDesc, setCouponDesc] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'flat'>('percent');
  const [couponVal, setCouponVal] = useState('10');
  const [couponMin, setCouponMin] = useState('1500');
  const [couponMax, setCouponMax] = useState('1000');

  const loadOrders = useCallback(async () => {
    if (!isAdmin) return;
    setOrdersLoading(true);
    try {
      const list = await fetchAllOrdersAdmin();
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (invCategory !== 'All' && p.category !== invCategory) return false;
      if (q) {
        return `${p.title} ${p.sku} ${p.brand} ${p.category}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, invSearch, invCategory]);

  const invTotalPages = Math.max(1, Math.ceil(filteredProducts.length / INV_PAGE_SIZE));
  const invCurrentPage = Math.min(invPage, invTotalPages);
  const invPageRows = filteredProducts.slice(
    (invCurrentPage - 1) * INV_PAGE_SIZE,
    invCurrentPage * INV_PAGE_SIZE
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'returns') {
      return orders.filter(
        (o) =>
          o.status === 'return_requested' ||
          o.status === 'return_approved' ||
          o.status === 'returned'
      );
    }
    if (orderFilter === 'active') {
      return orders.filter(
        (o) =>
          o.status === 'placed' ||
          o.status === 'confirmed' ||
          o.status === 'shipped' ||
          o.status === 'out_for_delivery'
      );
    }
    return orders;
  }, [orders, orderFilter]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8">
          <ShieldCheck className="w-10 h-10 text-[#E66A00] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#18181B]">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-[#52525B]">
            Sign in with the authorized store administrator Google account to manage inventory, orders, returns, and promotional coupons.
          </p>
          {!user && (
            <button
              type="button"
              onClick={() => void signIn()}
              className="mt-6 px-6 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Sign In with Google
            </button>
          )}
        </div>
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'returned')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const returnRequestsCount = orders.filter(
    (o) => o.status === 'return_requested' || o.status === 'return_approved'
  ).length;
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const result = await seedCatalogFromBackend();
      await Promise.all([refreshProducts(), refreshCoupons()]);
      pushToast(
        'success',
        `Synced ${result.productsSeeded} flagship products & ${result.couponsSeeded} coupons to Firestore.`
      );
    } catch {
      pushToast('error', 'Failed to seed catalog to Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const openEditProduct = (p: Product) => {
    setEditingProdId(p.id);
    setProdSku(p.sku);
    setProdTitle(p.title);
    setProdBrand(p.brand);
    setProdCat(p.category);
    setProdDesc(p.description);
    setProdPrice(String(p.price));
    setProdMrp(String(p.mrp));
    setProdStock(String(p.stock));
    setProdSeller(p.sellerName);
    setProdFlash(Boolean(p.isFlashDeal));
    setProdImage(p.imageUrl || '');
    setShowProdForm(true);
  };

  const resetProdForm = () => {
    setEditingProdId(null);
    setProdSku('');
    setProdTitle('');
    setProdBrand('');
    setProdCat('Electronics');
    setProdDesc('');
    setProdPrice('');
    setProdMrp('');
    setProdStock('10');
    setProdSeller('UtsavKart Assured');
    setProdFlash(false);
    setProdImage('');
    setShowProdForm(false);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSku = prodSku.trim();
    if (!SKU_REGEX.test(cleanedSku)) {
      pushToast('error', 'SKU may only contain letters, numbers, dashes, or underscores.');
      return;
    }
    if (prodDesc.trim().length < 10) {
      pushToast('error', 'Description must be at least 10 characters.');
      return;
    }
    const priceNum = Math.max(1, Number(prodPrice));
    const mrpNum = Math.max(priceNum, Number(prodMrp || prodPrice));
    const id = editingProdId || sanitizeId(`prod-${cleanedSku.toLowerCase()}`);

    try {
      await saveProduct(
        {
          id,
          sku: cleanedSku,
          title: prodTitle.trim(),
          brand: prodBrand.trim(),
          category: prodCat,
          description: prodDesc.trim(),
          price: priceNum,
          mrp: mrpNum,
          stock: Math.max(0, Number(prodStock)),
          ratingAvg: editingProdId
            ? products.find((p) => p.id === editingProdId)?.ratingAvg ?? 4.5
            : 4.5,
          reviewCount: editingProdId
            ? products.find((p) => p.id === editingProdId)?.reviewCount ?? 0
            : 0,
          imageUrl: prodImage.trim(),
          fallbackTone: 'charcoal-copper',
          sellerName: prodSeller.trim() || 'UtsavKart Assured',
          isFlashDeal: prodFlash,
          flashDealEndsAt: prodFlash
            ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            : undefined,
        },
        !editingProdId
      );
      await refreshProducts();
      resetProdForm();
      pushToast('success', editingProdId ? 'Product updated.' : 'Product created.');
    } catch {
      pushToast('error', 'Could not save product.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await removeProduct(id);
      await refreshProducts();
      pushToast('info', 'Product removed from Firestore.');
    } catch {
      pushToast('error', 'Could not delete product.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatusAdmin(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      pushToast('success', `Order updated to ${nextStatus.replace(/_/g, ' ')}.`);
    } catch {
      pushToast('error', 'Failed to update order status.');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponCode.trim().toUpperCase();
    if (!COUPON_CODE_REGEX.test(code) || code.length < 3) {
      pushToast('error', 'Coupon code must be 3–24 uppercase letters/numbers.');
      return;
    }
    try {
      await saveCoupon(
        {
          code,
          description: couponDesc.trim(),
          discountType: couponType,
          value: Number(couponVal),
          minCartValue: Number(couponMin),
          maxDiscount: Number(couponMax),
          active: true,
        },
        true
      );
      setCouponCode('');
      setCouponDesc('');
      await refreshCoupons();
      pushToast('success', `Coupon ${code} created.`);
    } catch {
      pushToast('error', 'Could not create coupon.');
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E2DC]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E66A00]">
            Store Operations
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#18181B]">
            Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {usingSeedFallback && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeed()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#141416] hover:bg-[#E66A00] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Syncing Firestore...' : 'Sync Flagship Items to Firestore'}
            </button>
          )}          {tab === 'inventory' && (
            <button type="button" onClick={() => void downloadInventoryReport(products)}
              className="px-4 py-2 border border-[#E5E2DC] bg-white text-xs font-semibold rounded-lg cursor-pointer">
              Download Inventory PDF
            </button>
          )}
          {tab === 'orders' && (
            <>
              <button type="button" onClick={() => void downloadOrdersReport(orders)}
                className="px-4 py-2 border border-[#E5E2DC] bg-white text-xs font-semibold rounded-lg cursor-pointer">
                Download Orders PDF
              </button>
              <button type="button" onClick={() => void downloadSalesReport(orders)}
                className="px-4 py-2 border border-[#E5E2DC] bg-white text-xs font-semibold rounded-lg cursor-pointer">
                Download Sales PDF
              </button>
            </>
          )}
          {tab === 'inventory' && (
            <button
              type="button"
              onClick={() => {
                resetProdForm();
                setShowProdForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E66A00] hover:bg-[#C85A00] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
        {[
          { label: 'Net Revenue', value: formatINR(totalRevenue), icon: ShieldCheck },
          { label: 'Open Returns', value: String(returnRequestsCount), icon: RotateCcw },
          { label: 'Catalog Products', value: String(products.length), icon: Tag },
          { label: 'Low Stock Alerts', value: String(lowStockCount), icon: AlertTriangle },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-[#E5E2DC] rounded-xl p-5 flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[#52525B]">{kpi.label}</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-[#18181B] tabular-nums">
                  {kpi.value}
                </p>
              </div>
              <Icon className="w-5 h-5 text-[#E66A00]" />
            </div>
          );
        })}
      </div>

      {/* Section Tabs */}
      <div className="mt-8 flex items-center gap-2 border-b border-[#E5E2DC]">
        {(
          [
            { key: 'inventory', label: `Inventory (${products.length})` },
            { key: 'orders', label: `Orders & Returns (${orders.length})` },
            { key: 'coupons', label: 'Coupons' },
          ] as Array<{ key: AdminTab; label: string }>
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.key
                ? 'border-[#E66A00] text-[#18181B]'
                : 'border-transparent text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Inventory Tab */}
      {tab === 'inventory' && (
        <div className="mt-6 space-y-5">
          {showProdForm && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                {editingProdId ? 'Edit Product' : 'Create New Product'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  value={prodSku}
                  onChange={(e) => setProdSku(e.target.value)}
                  placeholder="SKU (e.g. UTV-AUD-999)"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
                />
                <input
                  required
                  value={prodTitle}
                  onChange={(e) => setProdTitle(e.target.value)}
                  placeholder="Product Title"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm sm:col-span-2"
                />
                <input
                  required
                  value={prodBrand}
                  onChange={(e) => setProdBrand(e.target.value)}
                  placeholder="Brand"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
                />
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value as ProductCategory)}
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
                >
                  {ALL_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  value={prodSeller}
                  onChange={(e) => setProdSeller(e.target.value)}
                  placeholder="Seller Name"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
                />
                <input
                  required
                  type="number"
                  min={1}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="Selling Price (₹)"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
                />
                <input
                  required
                  type="number"
                  min={1}
                  value={prodMrp}
                  onChange={(e) => setProdMrp(e.target.value)}
                  placeholder="MRP (₹)"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
                />
                <input
                  required
                  type="number"
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  placeholder="Stock Qty"
                  className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
                />
              </div>
              <input
                value={prodImage}
                onChange={(e) => setProdImage(e.target.value)}
                placeholder="Image URL (optional)"
                className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
              />
              <textarea
                required
                rows={3}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder="Product description (at least 10 characters)"
                className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
              />
              <label className="inline-flex items-center gap-2 text-sm text-[#18181B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodFlash}
                  onChange={(e) => setProdFlash(e.target.checked)}
                  className="accent-[#E66A00]"
                />
                Feature in Flash Deals countdown
              </label>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Save Product
                </button>
                <button
                  type="button"
                  onClick={resetProdForm}
                  className="px-5 py-2 bg-[#F3F2EE] text-[#18181B] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={invSearch}
              onChange={(e) => {
                setInvSearch(e.target.value);
                setInvPage(1);
              }}
              placeholder="Search SKU, title, or brand..."
              className="w-full sm:w-72 px-3.5 py-2 bg-white border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
            />
            <select
              value={invCategory}
              onChange={(e) => {
                setInvCategory(e.target.value as 'All' | ProductCategory);
                setInvPage(1);
              }}
              className="px-3.5 py-2 bg-white border border-[#E5E2DC] rounded-lg text-sm outline-none focus:border-[#E66A00]"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="text-xs text-[#52525B] tabular-nums ml-auto">
              Page {invCurrentPage} of {invTotalPages} ({filteredProducts.length} items)
            </span>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F7] border-b border-[#E5E2DC] text-xs text-[#52525B] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4">Deal</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EDE7]">
                {invPageRows.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F7]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#18181B] truncate max-w-[300px]">{p.title}</p>
                      <p className="text-xs font-mono text-[#71717A]">{p.sku} · {p.brand}</p>
                    </td>
                    <td className="py-3 px-4 text-[#52525B]">{p.category}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(p.price)}
                    </td>
                    <td className={`py-3 px-4 text-right font-mono tabular-nums ${p.stock <= 5 ? 'text-[#E66A00] font-semibold' : ''}`}>
                      {p.stock}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#52525B]">
                      {p.isFlashDeal ? 'Flash Deal' : 'Standard'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="text-xs font-semibold text-[#18181B] hover:text-[#E66A00] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p.id)}
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {invTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={invCurrentPage === 1}
                onClick={() => setInvPage((p) => Math.max(1, p - 1))}
                className="px-4 py-1.5 bg-white border border-[#E5E2DC] rounded-lg text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="text-xs font-mono text-[#52525B] tabular-nums">
                {invCurrentPage} / {invTotalPages}
              </span>
              <button
                type="button"
                disabled={invCurrentPage === invTotalPages}
                onClick={() => setInvPage((p) => Math.min(invTotalPages, p + 1))}
                className="px-4 py-1.5 bg-white border border-[#E5E2DC] rounded-lg text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Orders & Returns Tab */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-2">
            {(
              [
                { key: 'all', label: `All (${orders.length})` },
                { key: 'returns', label: `Returns (${returnRequestsCount})` },
                { key: 'active', label: 'In Fulfillment' },
              ] as Array<{ key: typeof orderFilter; label: string }>
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setOrderFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  orderFilter === f.key
                    ? 'bg-[#141416] text-white'
                    : 'bg-white border border-[#E5E2DC] text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-xl overflow-x-auto">
            {ordersLoading ? (
              <div className="p-8 text-sm text-[#52525B]">Loading customer orders...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#52525B]">
                <Package className="w-7 h-7 text-[#D4D4D8] mx-auto mb-2" />
                No matching orders in this view.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF9F7] border-b border-[#E5E2DC] text-xs text-[#52525B] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Return Details</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE7]">
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 px-4">
                        <p className="font-mono font-semibold text-[#18181B]">{order.orderNumber}</p>
                        <p className="text-xs text-[#71717A]">
                          {formatFirestoreDate(order.createdAt)} · {order.paymentMethod}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#18181B]">{order.customerName}</p>
                        <p className="text-xs text-[#71717A]">
                          {order.shippingAddress.city} · {order.shippingAddress.pincode}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#52525B] max-w-[260px]">
                        {order.returnReason ? (
                          <div>
                            <p className="font-semibold text-[#E66A00]">{order.returnReason}</p>
                            <p className="text-[#71717A]">
                              Refund: {refundMethodLabel(order.returnRefundMethod)}
                            </p>
                            {order.returnNote && (
                              <p className="truncate mt-0.5">{order.returnNote}</p>
                            )}
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatINR(order.totalAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1.5 border border-[#E5E2DC] rounded-lg text-xs font-medium bg-[#FAF9F7] outline-none focus:border-[#E66A00]"
                        >
                          <option value="placed">Placed</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="shipped">Shipped</option>
                          <option value="out_for_delivery">Out for Delivery</option>
                          <option value="delivered">Delivered</option>
                          <option value="return_requested">Return Requested</option>
                          <option value="return_approved">Return Approved</option>
                          <option value="returned">Returned &amp; Refunded</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Coupons Tab */}
      {tab === 'coupons' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Create Coupon
            </h2>
            <input
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. DIWALI15)"
              className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
            />
            <input
              required
              value={couponDesc}
              onChange={(e) => setCouponDesc(e.target.value)}
              placeholder="Short description shown to shoppers"
              className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={couponType}
                onChange={(e) => setCouponType(e.target.value as 'percent' | 'flat')}
                className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <input
                required
                type="number"
                min={1}
                value={couponVal}
                onChange={(e) => setCouponVal(e.target.value)}
                placeholder="Value"
                className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
              />
              <input
                required
                type="number"
                min={0}
                value={couponMin}
                onChange={(e) => setCouponMin(e.target.value)}
                placeholder="Min Cart (₹)"
                className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
              />
              <input
                required
                type="number"
                min={0}
                value={couponMax}
                onChange={(e) => setCouponMax(e.target.value)}
                placeholder="Max Discount (₹)"
                className="px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Add Coupon
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-xl divide-y divide-[#F0EDE7]">
            {coupons.map((c) => (
              <div key={c.code} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-bold text-[#18181B]">
                    {c.code}{' '}
                    <span className="font-sans text-xs font-medium text-[#15803D]">
                      · {c.active ? 'Active' : 'Inactive'}
                    </span>
                  </p>
                  <p className="text-xs text-[#52525B] mt-0.5">{c.description}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete coupon ${c.code}`}
                  onClick={async () => {
                    await removeCoupon(c.code);
                    await refreshCoupons();
                    pushToast('info', `Deleted ${c.code}.`);
                  }}
                  className="p-2 text-[#71717A] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
