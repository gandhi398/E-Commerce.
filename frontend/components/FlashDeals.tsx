import { useEffect, useState } from 'react';
import { Clock, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcDiscountPercent, formatCountdown, formatINR } from '../lib/format';
import { ProductMedia } from './ProductMedia';

export function FlashDeals() {
  const { products, addToCart, openProduct, coupons, pushToast } = useApp();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const deals = products.filter((p) => p.isFlashDeal).slice(0, 4);
  if (deals.length === 0) return null;

  // Deals refresh every day: count down to the next midnight
  const midnight = new Date(nowMs);
  midnight.setHours(24, 0, 0, 0);
  const soonestDealEnd = midnight.toISOString();

  const featuredCoupon = coupons.find((c) => c.active);

  return (
    <section
      id="flash-deals"
      className="max-w-[1400px] mx-auto px-4 md:px-8 pt-12 pb-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E2DC]">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#E66A00] mb-1">
            Limited-Time Festive Savings
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#18181B]">
            Flash Deals
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {featuredCoupon && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(featuredCoupon.code).catch(() => {});
                pushToast('success', `Copied ${featuredCoupon.code} — apply in bag.`);
              }}
              className="text-xs text-[#52525B] hover:text-[#18181B] cursor-pointer"
            >
              Use code{' '}
              <span className="font-mono font-semibold text-[#18181B] underline underline-offset-2">
                {featuredCoupon.code}
              </span>
            </button>
          )}
          <div className="inline-flex items-center gap-2 bg-[#141416] text-white px-3.5 py-2 rounded-lg text-xs font-medium">
            <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Ends in</span>
            <span className="font-mono font-semibold tabular-nums text-[#F59E0B]">
              {formatCountdown(soonestDealEnd, nowMs)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
        {deals.map((product) => {
          const discount = calcDiscountPercent(product.mrp, product.price);
          return (
            <article
              key={product.id}
              className="group bg-white border border-[#E5E2DC] rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => openProduct(product)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE6] text-left cursor-pointer"
              >
                <ProductMedia
                  src={product.imageUrl}
                  alt={product.title}
                  category={product.category}
                  brand={product.brand}
                  fallbackTone={product.fallbackTone}
                  className="group-hover:scale-[1.03] transition-transform duration-300"
                />
              </button>

              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center gap-2 text-xs text-[#52525B]">
                  <span>{product.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#15803D] font-medium tabular-nums">
                    <Star className="w-3 h-3 fill-[#15803D] text-[#15803D]" />
                    {product.ratingAvg.toFixed(1)}
                  </span>
                  {discount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#E66A00] font-semibold tabular-nums">
                        {discount}% off
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openProduct(product)}
                  className="mt-1.5 text-left font-display text-[15px] font-semibold text-[#18181B] leading-snug line-clamp-2 hover:text-[#E66A00] transition-colors cursor-pointer"
                >
                  {product.title}
                </button>

                <div className="mt-auto pt-4 flex items-end justify-between gap-3">
                  <div>
                    <div className="font-mono text-base font-semibold text-[#18181B] tabular-nums">
                      {formatINR(product.price)}
                    </div>
                    {product.mrp > product.price && (
                      <div className="font-mono text-xs text-[#71717A] line-through tabular-nums">
                        {formatINR(product.mrp)}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => void addToCart(product, 1)}
                    className="px-3.5 py-2 bg-[#141416] hover:bg-[#E66A00] disabled:bg-[#D4D4D8] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {product.stock > 0 ? 'Add to Bag' : 'Sold Out'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
