import type { Order, Product } from '../types/marketplace';
import { formatFirestoreDate } from './format';

const STORE_NAME = 'G Kart';
const money = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-IN')}`;
const stamp = () => new Date().toLocaleString('en-IN');

// jsPDF is loaded only when a download button is clicked
async function newDoc(title: string) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(STORE_NAME, 14, 18);
  doc.setFontSize(12);
  doc.text(title, 14, 26);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`Generated ${stamp()}`, 14, 32);
  doc.setTextColor(0);
  return { doc, autoTable: autoTableModule.default };
}

const lastY = (doc: any) => (doc.lastAutoTable?.finalY ?? 40) + 8;
const head = { fillColor: [20, 20, 22] as [number, number, number] };

export async function downloadInvoice(order: Order) {
  const { doc, autoTable } = await newDoc(`Invoice ${order.orderNumber}`);
  const a = order.shippingAddress;
  doc.setFontSize(10);
  doc.text(
    [
      `Order date: ${formatFirestoreDate(order.createdAt)}`,
      `Status: ${order.status.replace(/_/g, ' ')}`,
      `Payment: ${order.paymentMethod}${order.paymentRef ? ' (' + order.paymentRef + ')' : ''}`,
      '',
      'Ship to:',
      a.fullName,
      `${a.line1}, ${a.city}, ${a.state} - ${a.pincode}`,
      `Phone: ${a.phone}`,
    ],
    14,
    40
  );
  autoTable(doc, {
    startY: 88,
    head: [['Item', 'Qty', 'Price', 'Amount']],
    body: order.items.map((i) => [i.title, i.quantity, money(i.price), money(i.price * i.quantity)]),
    headStyles: head,
    columnStyles: { 0: { cellWidth: 95 } },
  });
  const rows: [string, string][] = [['Subtotal', money(order.subtotal)]];
  if (order.couponDiscount) rows.push([`Coupon ${order.couponCode || ''}`, '- ' + money(order.couponDiscount)]);
  rows.push(['Delivery', order.deliveryFee ? money(order.deliveryFee) : 'FREE']);
  rows.push(['Total paid', money(order.totalAmount)]);
  autoTable(doc, { startY: lastY(doc), body: rows, theme: 'plain', tableWidth: 80, margin: { left: 116 }, styles: { fontStyle: 'bold' } });
  doc.save(`invoice-${order.orderNumber}.pdf`);
}

export async function downloadOrdersReport(orders: Order[]) {
  const { doc, autoTable } = await newDoc(`Orders report (${orders.length} orders)`);
  autoTable(doc, {
    startY: 38,
    head: [['Order', 'Date', 'Customer', 'Payment', 'Status', 'Total']],
    body: orders.map((o) => [
      o.orderNumber,
      formatFirestoreDate(o.createdAt),
      o.customerName,
      o.paymentMethod,
      o.status.replace(/_/g, ' '),
      money(o.totalAmount),
    ]),
    headStyles: head,
    styles: { fontSize: 8 },
  });
  doc.save('orders-report.pdf');
}

export async function downloadSalesReport(orders: Order[]) {
  const sold = orders.filter((o) => !['cancelled', 'returned'].includes(o.status));
  const revenue = sold.reduce((s, o) => s + o.totalAmount, 0);
  const discounts = sold.reduce((s, o) => s + o.couponDiscount, 0);
  const { doc, autoTable } = await newDoc('Sales report');
  autoTable(doc, {
    startY: 38,
    head: [['Summary', '']],
    body: [
      ['Orders counted (cancelled and returned excluded)', String(sold.length)],
      ['Total revenue', money(revenue)],
      ['Average order value', money(sold.length ? revenue / sold.length : 0)],
      ['Coupon discounts given', money(discounts)],
    ],
    headStyles: head,
  });

  const byProduct = new Map<string, { units: number; amount: number }>();
  for (const o of sold) {
    for (const i of o.items) {
      const row = byProduct.get(i.title) || { units: 0, amount: 0 };
      row.units += i.quantity;
      row.amount += i.price * i.quantity;
      byProduct.set(i.title, row);
    }
  }
  autoTable(doc, {
    startY: lastY(doc),
    head: [['Product', 'Units sold', 'Sales']],
    body: [...byProduct.entries()].sort((a, b) => b[1].amount - a[1].amount).map(([t, r]) => [t, r.units, money(r.amount)]),
    headStyles: head,
    columnStyles: { 0: { cellWidth: 110 } },
  });

  const byPay = new Map<string, { n: number; amount: number }>();
  for (const o of sold) {
    const row = byPay.get(o.paymentMethod) || { n: 0, amount: 0 };
    row.n += 1;
    row.amount += o.totalAmount;
    byPay.set(o.paymentMethod, row);
  }
  autoTable(doc, {
    startY: lastY(doc),
    head: [['Payment method', 'Orders', 'Amount']],
    body: [...byPay.entries()].map(([m, r]) => [m, r.n, money(r.amount)]),
    headStyles: head,
  });
  doc.save('sales-report.pdf');
}

export async function downloadInventoryReport(products: Product[]) {
  const { doc, autoTable } = await newDoc(`Inventory report (${products.length} products)`);
  autoTable(doc, {
    startY: 38,
    head: [['SKU', 'Product', 'Category', 'Price', 'Stock']],
    body: [...products]
      .sort((a, b) => a.stock - b.stock)
      .map((p) => [p.sku, p.title, p.category, money(p.price), p.stock <= 5 ? `${p.stock} (low)` : String(p.stock)]),
    headStyles: head,
    styles: { fontSize: 8 },
    columnStyles: { 1: { cellWidth: 75 } },
  });
  doc.save('inventory-report.pdf');
}