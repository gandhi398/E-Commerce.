import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { FlashDeals } from './components/FlashDeals';
import { CatalogSection } from './components/CatalogSection';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { OrdersView } from './components/OrdersView';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';

function ToastStack() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-[#141416] text-white border border-white/10 shadow-xl rounded-lg px-4 py-3 text-xs font-medium flex items-center gap-2.5"
        >
          {toast.kind === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
          )}
          {toast.kind === 'error' && (
            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          {toast.kind === 'info' && (
            <Info className="w-4 h-4 text-[#F59E0B] shrink-0" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function StorefrontShell() {
  const { activeView } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F3] text-[#18181B]">
      <Header />

      <main className="flex-1">
        <ErrorBoundary>
          {activeView === 'home' && (
            <>
              <HeroSection />
              <FlashDeals />
              <CatalogSection />
            </>
          )}
          {activeView === 'product' && <ProductDetailView />}
          {activeView === 'checkout' && <CheckoutView />}
          {activeView === 'orders' && <OrdersView />}
          {activeView === 'admin' && <AdminDashboard />}
        </ErrorBoundary>
      </main>

      <Footer />
      <CartDrawer />
      <ToastStack />
    </div>
  );
}

export function UtsavKartApp() {
  return (
    <AppProvider>
      <StorefrontShell />
    </AppProvider>
  );
}
