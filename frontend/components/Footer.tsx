import { useApp } from '../context/AppContext';
import { ProductCategory } from '../types/marketplace';

export function Footer() {
  const { setActiveView, setSelectedCategory } = useApp();

  const jumpToCategory = (cat: 'All' | ProductCategory) => {
    setSelectedCategory(cat);
    setActiveView('home');
    window.setTimeout(() => {
      document.getElementById('marketplace-catalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <footer className="bg-[#141416] text-white/80 mt-16">
      <div className="max-w-[1400px] mx-auto px-6 md:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <div className="font-display text-xl font-extrabold text-white">
            G<span className="text-[#F59E0B]">Kart</span>
          </div>
          <p className="mt-3 text-xs text-white/60 leading-relaxed max-w-xs">
            Curated festive shopping across India with assured warranty, pincode delivery checks, and flexible UPI or Cash on Delivery checkout.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
            Categories
          </h3>
          <ul className="space-y-2 text-xs text-white/65">
            {(['Audio', 'Fashion', 'Watches', 'Home & Decor', 'Cameras'] as ProductCategory[]).map(
              (cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => jumpToCategory(cat)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {cat}
                  </button>
                </li>
              )
            )}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
            Account
          </h3>
          <ul className="space-y-2 text-xs text-white/65">
            <li>
              <button
                type="button"
                onClick={() => setActiveView('orders')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Track Orders
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActiveView('checkout')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Checkout
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => jumpToCategory('All')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                All Products
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
            Payments Accepted
          </h3>
          <p className="text-xs text-white/65 leading-relaxed">
            UPI (Google Pay, PhonePe, Paytm, BHIM) · Cash on Delivery · Debit &amp; Credit Cards
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1400px] mx-auto px-6 md:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-white/50">
          <span>© 2026 G Kart India. All rights reserved.</span>
          <span>Prices inclusive of applicable GST</span>
        </div>
      </div>
    </footer>
  );
}
