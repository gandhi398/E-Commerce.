import { DemoLogin } from './DemoLogin';
import React, { useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_CATEGORIES, ProductCategory } from '../types/marketplace';

export function Header() {
  const {
    user,
    isAdmin,
    signIn,
    logOut,
    cartCount,
    setCartOpen,
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    pushToast,
  } = useApp();

  const [promoDismissed, setPromoDismissed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeView !== 'home') setActiveView('home');
    window.setTimeout(() => {
      document.getElementById('marketplace-catalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const copyCoupon = () => {
    navigator.clipboard?.writeText('FESTIVE10').catch(() => {});
    pushToast('success', 'Copied code FESTIVE10 for 10% off.');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#141416] text-white shadow-sm">
      {!promoDismissed && (
        <div className="bg-[#E66A00] text-white text-xs h-8 px-10 flex items-center justify-center relative">
          <button
            type="button"
            onClick={copyCoupon}
           className="hover:underline underline-offset-2 font-medium truncate min-w-0 cursor-pointer"
          >
            Festive Season Offer: Extra 10% off above ₹2,000 with code{' '}
            <span className="font-mono font-semibold">FESTIVE10</span> · Free delivery above ₹999
          </button>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 hover:bg-white/15 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Clean single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            setActiveView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
        >
          <span>G</span>
          <span className="text-[#F59E0B]">Kart</span>
        </button>

        {/* Zone 2: Unified Marketplace Search (Amazon/Flipkart core workflow) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden sm:flex flex-1 max-w-2xl items-center bg-white rounded-lg overflow-hidden h-10 focus-within:ring-2 focus-within:ring-[#E66A00]"
        >
          <select
            aria-label="Search category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'All' | ProductCategory)}
            className="h-full bg-[#F3F2EE] text-[#18181B] text-xs font-medium px-3 border-r border-[#E5E2DC] outline-none cursor-pointer shrink-0"
          >
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headphones, silk kurtas, smartwatches, brass lamps..."
            className="flex-1 h-full px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] outline-none bg-transparent min-w-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="p-2 text-[#71717A] hover:text-[#18181B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Search products"
            className="h-full px-4 bg-[#E66A00] hover:bg-[#C85A00] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Zone 3: Account, Orders, Admin (if authorized), Cart */}
        <nav className="flex items-center gap-3 md:gap-5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className={`hidden md:flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeView === 'admin'
                  ? 'text-[#F59E0B] underline underline-offset-4'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveView('orders')}
            className={`hidden md:flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeView === 'orders'
                ? 'text-[#F59E0B] underline underline-offset-4'
                : 'text-white/85 hover:text-white'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Orders</span>
          </button>

          <div className="relative">
            {user ? (
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="flex items-center gap-1.5 text-sm font-medium text-white/90 hover:text-white whitespace-nowrap shrink-0 cursor-pointer py-1.5"
              >
                <span className="w-7 h-7 rounded-full bg-[#2E2E33] border border-white/15 flex items-center justify-center text-xs font-semibold text-[#F59E0B]">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </span>
                <span className="hidden lg:inline max-w-[100px] truncate">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-white/60" />
              </button>
            ) : (
              <>
              <button
                type="button"
                onClick={() => void signIn()}
                className="flex items-center gap-1.5 text-sm font-medium text-white/90 hover:text-white whitespace-nowrap shrink-0 cursor-pointer py-1.5"
              >
                <UserIcon className="w-4 h-4" />
                <span>Sign In</span>
              </button>
              <DemoLogin />
              </>
            )}

            {accountOpen && user && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setAccountOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white text-[#18181B] rounded-xl shadow-lg border border-[#E5E2DC] py-2 z-40">
                  <div className="px-4 py-2 border-b border-[#E5E2DC]">
                    <p className="text-sm font-semibold truncate">{user.displayName}</p>
                    <p className="text-xs text-[#52525B] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      setActiveView('orders');
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-[#F7F6F3] flex items-center gap-2 cursor-pointer"
                  >
                    <Package className="w-4 h-4 text-[#52525B]" />
                    My Orders & Addresses
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        setActiveView('admin');
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-[#F7F6F3] flex items-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#E66A00]" />
                      Admin Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      void logOut();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2 border-t border-[#E5E2DC] mt-1 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-2 bg-[#E66A00] hover:bg-[#C85A00] text-white px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Bag</span>
            <span className="font-mono tabular-nums text-xs bg-black/25 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}