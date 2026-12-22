import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal, Star, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_CATEGORIES, ProductCategory } from '../types/marketplace';
import { calcDiscountPercent, formatINR } from '../lib/format';
import { ProductMedia } from './ProductMedia';

const PAGE_SIZE = 24;

export function CatalogSection() {
  const {
    products,
    productsLoading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    addToCart,
    openProduct,
  } = useApp();

  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [maxPrice, setMaxPrice] = useState<number>(80000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating' | 'discount'>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const brands = useMemo(() => {
    const pool =
      selectedCategory === 'All'
        ? products
        : products.filter((p) => p.category === selectedCategory);
    const unique = Array.from(new Set(pool.map((p) => p.brand))).sort();
    return ['All', ...unique];
  }, [products, selectedCategory]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedBrand !== 'All' && p.brand !== selectedBrand) return false;
      if (p.price > maxPrice) return false;
      if (p.ratingAvg < minRating) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...base].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...base].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...base].sort((a, b) => b.ratingAvg - a.ratingAvg);
    if (sortBy === 'discount') {
      return [...base].sort(
        (a, b) =>
          calcDiscountPercent(b.mrp, b.price) - calcDiscountPercent(a.mrp, a.price)
      );
    }
    return base;
  }, [products, searchQuery, selectedCategory, selectedBrand, maxPrice, minRating, inStockOnly, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, selectedBrand, maxPrice, minRating, inStockOnly, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    document.getElementById('marketplace-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedBrand('All');
    setMaxPrice(80000);
    setMinRating(0);
    setInStockOnly(false);
    setSearchQuery('');
    setSortBy('featured');
    setPage(1);
  };

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedBrand !== 'All' ||
    maxPrice < 80000 ||
    minRating > 0 ||
    inStockOnly ||
    Boolean(searchQuery);

  return (
    <section
      id="marketplace-catalog"
      className="max-w-[1400px] mx-auto px-4 md:px-8 py-12"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E5E2DC]">
        <div>
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#18181B]">
            Explore Marketplace
          </h2>
          <p className="mt-1 text-sm text-[#52525B] tabular-nums">
            Showing {filtered.length === 0 ? 0 : startIdx + 1}–
            {Math.min(startIdx + PAGE_SIZE, filtered.length)} of {filtered.length} products
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            {searchQuery ? ` for “${searchQuery}”` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-[#E5E2DC] rounded-lg text-sm font-medium text-[#18181B] hover:border-[#18181B] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {showFilters ? 'Hide Filters' : 'Filters'}
          </button>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3.5 py-2 bg-white border border-[#E5E2DC] rounded-lg text-sm font-medium text-[#18181B] outline-none focus:border-[#E66A00] cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>
      </div>

      {/* Category interactive segmented controls with product counts */}
      <div className="flex items-center gap-2 overflow-x-auto py-4">
        {ALL_CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          const count = categoryCounts[category] || 0;
          return (
            <button
              key={category}
              type="button"
              onClick={() => {
                setSelectedCategory(category as 'All' | ProductCategory);
                setSelectedBrand('All');
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-[#141416] text-white'
                  : 'bg-white border border-[#E5E2DC] text-[#52525B] hover:text-[#18181B] hover:border-[#18181B]'
              }`}
            >
              <span>{category}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? 'text-[#F59E0B]' : 'text-[#71717A]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="mb-6 bg-white border border-[#E5E2DC] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-2">
              Brand
            </label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm bg-[#FAF9F7] outline-none focus:border-[#E66A00]"
            >
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-2 tabular-nums">
              Max Price: {formatINR(maxPrice)}
            </label>
            <input
              type="range"
              min={1500}
              max={80000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#E66A00] mt-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-2">
              Minimum Rating
            </label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full px-3 py-2 border border-[#E5E2DC] rounded-lg text-sm bg-[#FAF9F7] outline-none focus:border-[#E66A00]"
            >
              <option value={0}>Any rating</option>
              <option value={4}>4.0 ★ &amp; above</option>
              <option value={4.5}>4.5 ★ &amp; above</option>
              <option value={4.7}>4.7 ★ &amp; above</option>
            </select>
          </div>

          <div className="flex flex-col justify-between">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#18181B] cursor-pointer mt-5">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 accent-[#E66A00]"
              />
              In stock only
            </label>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E66A00] hover:underline w-fit cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Reset all filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Product Grid */}
      {productsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-[#EAE7E1]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-24 bg-[#EAE7E1] rounded" />
                <div className="h-5 w-4/5 bg-[#EAE7E1] rounded" />
                <div className="h-4 w-1/3 bg-[#EAE7E1] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : pageItems.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-xl py-16 px-6 text-center mt-4">
          <h3 className="font-display text-lg font-bold text-[#18181B]">
            No matching products found
          </h3>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Try loosening your price range, rating filter, or search term.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-5 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
            {pageItems.map((product) => {
              const discount = calcDiscountPercent(product.mrp, product.price);
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#E5E2DC] rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => openProduct(product)}
                    className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE6] cursor-pointer"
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

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#52525B]">
                      <span className="uppercase tracking-wide font-medium">
                        {product.brand}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{product.category}</span>
                      {product.stock <= 5 && product.stock > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E66A00] font-medium">
                            Only {product.stock} left
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openProduct(product)}
                      className="mt-2 text-left font-display text-base font-semibold text-[#18181B] leading-snug line-clamp-2 hover:text-[#E66A00] transition-colors cursor-pointer"
                    >
                      {product.title}
                    </button>

                    <div className="mt-2 flex items-center gap-2 text-xs text-[#52525B]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#15803D] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#15803D] text-[#15803D]" />
                        {product.ratingAvg.toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {product.reviewCount} ratings
                      </span>
                    </div>

                    <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-[#F0EDE7]">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                            {formatINR(product.price)}
                          </span>
                          {discount > 0 && (
                            <span className="text-xs font-semibold text-[#15803D] tabular-nums">
                              {discount}% off
                            </span>
                          )}
                        </div>
                        {product.mrp > product.price && (
                          <div className="font-mono text-xs text-[#71717A] line-through tabular-nums">
                            MRP {formatINR(product.mrp)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => void addToCart(product, 1)}
                        className="px-4 py-2 bg-[#E66A00] hover:bg-[#C85A00] disabled:bg-[#D4D4D8] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => goToPage(currentPage - 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 bg-white border border-[#E5E2DC] rounded-lg text-xs font-semibold text-[#18181B] disabled:opacity-40 hover:border-[#18181B] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>

              <span className="px-4 py-2 text-xs font-medium text-[#52525B] tabular-nums">
                Page <strong className="font-mono text-[#18181B]">{currentPage}</strong> of{' '}
                <strong className="font-mono text-[#18181B]">{totalPages}</strong>
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 bg-white border border-[#E5E2DC] rounded-lg text-xs font-semibold text-[#18181B] disabled:opacity-40 hover:border-[#18181B] cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
