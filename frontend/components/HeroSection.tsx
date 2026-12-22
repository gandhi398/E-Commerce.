import { ArrowRight, RotateCcw, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function HeroSection() {
  const { setSelectedCategory } = useApp();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="w-full bg-[#141416] text-white">
      <div className="max-w-[1400px] mx-auto relative overflow-hidden">
        <div className="relative min-h-[420px] lg:min-h-[500px] flex items-center">
          <img
            src="/src/assets/images/hero_festive_bazaar_1797844588505.jpg"
            alt="Curated festive electronics, watch, brass lamp, and saffron silk textile on dark basalt"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#141416]/95 via-[#141416]/75 to-[#141416]/15"
          />

          <div className="relative z-10 px-6 md:px-12 py-14 max-w-2xl">
            <p className="text-xs font-medium tracking-wider uppercase text-[#F59E0B] mb-3">
              Grand Festive Edit · G Kart India
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-white text-balance">
              Curated essentials for the festive season
            </h1>
            <p className="mt-4 text-base text-white/80 leading-relaxed max-w-lg">
              Shop flagship audio, handloom silk apparel, precision watches, and brass decor with instant pincode delivery checks, UPI &amp; Cash on Delivery, and verified buyer reviews.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollTo('flash-deals')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Shop Flash Deals
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  scrollTo('marketplace-catalog');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Storefront Trust Strip */}
      <div className="border-t border-white/10 bg-[#1B1B1F]">
        <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-white/85">
          <div className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>Free delivery above ₹999</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>UPI, Card &amp; Cash on Delivery</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>Assured brand warranty</span>
          </div>
          <div className="flex items-center gap-2.5">
            <RotateCcw className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>7-day easy returns &amp; replacements</span>
          </div>
        </div>
      </div>
    </section>
  );
}
