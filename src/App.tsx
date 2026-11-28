import { useState, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import {
  CATALOG_ITEMS,
  CATEGORY_SECTIONS,
  CategoryId,
} from './data/catalog';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProductShowcase } from './components/ProductShowcase';
import { ProductPageView } from './components/ProductPageView';
import { CommercialHighlights } from './components/CommercialHighlights';
import { AboutSection } from './components/AboutSection';
import { TechnicalVisitSection } from './components/TechnicalVisitSection';
import { TechnicalVisitModal } from './components/TechnicalVisitForm';
import { AdminSettingsModal } from './components/AdminSettingsModal';
import { RegionalCoverage } from './components/RegionalCoverage';
import { QuoteBanner } from './components/QuoteBanner';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ConsultantHighlightBanner } from './components/ConsultantHighlightBanner';
import { IntelligentConsultantModal } from './components/IntelligentConsultantModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { SupportBotWidget } from './components/SupportBotWidget';
import { useCart } from './context/CartContext';

const VALID_CATEGORY_IDS = new Set<string>(CATEGORY_SECTIONS.map((c) => c.id));
const VALID_PRODUCT_IDS = new Set<string>(CATALOG_ITEMS.map((p) => p.id));
const HOME_SECTION_IDS = new Set([
  'inicio',
  'nossos-produtos',
  'sobre',
  'visita-tecnica',
  'contato',
]);

function parseCategoryFromHash(hash: string): CategoryId | 'todos' {
  const prefix = '#categoria/';
  if (hash.startsWith(prefix)) {
    const candidate = hash.slice(prefix.length);
    if (VALID_CATEGORY_IDS.has(candidate)) {
      return candidate as CategoryId;
    }
  }
  return 'todos';
}

function parseProductFromHash(hash: string): string | null {
  const prefix = '#produto/';
  if (hash.startsWith(prefix)) {
    const candidate = hash.slice(prefix.length);
    if (VALID_PRODUCT_IDS.has(candidate)) {
      return candidate;
    }
  }
  return null;
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<
    CategoryId | 'todos'
  >(() =>
    typeof window !== 'undefined'
      ? parseCategoryFromHash(window.location.hash)
      : 'todos'
  );
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    () =>
      typeof window !== 'undefined'
        ? parseProductFromHash(window.location.hash)
        : null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isTechnicalVisitOpen, setIsTechnicalVisitOpen] = useState(false);
  const [isConsultantOpen, setIsConsultantOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#consultor'
  );
  const [isAdminOpen, setIsAdminOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );
  const [isChatOpen, setIsChatOpen] = useState(false);
  const {
    isCartOpen,
    isCheckoutOpen,
    isOrderTrackerOpen,
    openOrderTracker,
  } = useCart();

  const scrollToHomeSection = useCallback((sectionId: string) => {
    window.requestAnimationFrame(() => {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }, 40);
    });
  }, []);

  useLayoutEffect(() => {
    if (selectedProductId) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [selectedProductId]);

  useEffect(() => {
    const syncFromLocation = () => {
      const hash = window.location.hash;
      if (hash === '#admin') {
        setIsAdminOpen(true);
        return;
      }
      if (hash === '#consultor') {
        setIsConsultantOpen(true);
        return;
      }
      if (hash.startsWith('#pedido/')) {
        openOrderTracker();
        return;
      }

      const nextProd = parseProductFromHash(hash);
      if (nextProd) {
        setSelectedProductId(nextProd);
        return;
      }

      setSelectedProductId(null);
      const next = parseCategoryFromHash(hash);

      setSelectedCategory((prev) => {
        if (prev !== next && next !== 'todos') {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
        return next;
      });

      if (next === 'todos') {
        const sectionCandidate = hash.startsWith('#') ? hash.slice(1) : '';
        if (HOME_SECTION_IDS.has(sectionCandidate)) {
          scrollToHomeSection(sectionCandidate);
        }
      }
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, [scrollToHomeSection, openOrderTracker]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#pedido/')) {
      openOrderTracker();
    }
  }, [openOrderTracker]);

  const handleNavigateCategory = useCallback(
    (category: CategoryId | 'todos', scrollToSectionId?: string) => {
      setSelectedProductId(null);
      setSelectedCategory(category);

      if (category !== 'todos') {
        const targetHash = `#categoria/${category}`;
        if (window.location.hash !== targetHash) {
          window.history.pushState(null, '', targetHash);
        }
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        return;
      }

      const targetSection = scrollToSectionId ?? 'nossos-produtos';
      const targetHash = `#${targetSection}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      scrollToHomeSection(targetSection);
    },
    [scrollToHomeSection]
  );

  const handleSelectProduct = useCallback((productId: string) => {
    const item = CATALOG_ITEMS.find((p) => p.id === productId);
    if (!item) return;

    setSelectedProductId(productId);
    setSelectedCategory(item.categoryId);
    const targetHash = `#produto/${productId}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  }, []);

  const selectedProduct = useMemo(
    () =>
      selectedProductId
        ? (CATALOG_ITEMS.find((p) => p.id === selectedProductId) ?? null)
        : null,
    [selectedProductId]
  );

  const isCategoryPage = !selectedProduct && selectedCategory !== 'todos';
  const hideFloatingWhatsApp =
    isModalOpen ||
    isMobileMenuOpen ||
    isTechnicalVisitOpen ||
    isConsultantOpen ||
    isAdminOpen ||
    isCartOpen ||
    isCheckoutOpen ||
    isOrderTrackerOpen ||
    isChatOpen;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#334155] overflow-x-clip">
      <Header
        selectedCategory={selectedCategory}
        onNavigateCategory={handleNavigateCategory}
        onSelectProduct={handleSelectProduct}
        onMobileMenuChange={setIsMobileMenuOpen}
        onOpenTechnicalVisit={() => setIsTechnicalVisitOpen(true)}
        onOpenOrderTracker={openOrderTracker}
      />

      <main className="flex-1">
        {selectedProduct ? (
          <>
            <ProductPageView
              item={selectedProduct}
              onSelectCategory={(cat) => handleNavigateCategory(cat)}
              onSelectProduct={handleSelectProduct}
            />
            <QuoteBanner />
          </>
        ) : !isCategoryPage ? (
          <>
            <Hero
              onSelectCategory={(cat) => handleNavigateCategory(cat)}
              onOpenTechnicalVisit={() => setIsTechnicalVisitOpen(true)}
            />
            <ConsultantHighlightBanner
              onOpenConsultant={() => setIsConsultantOpen(true)}
            />
            <ProductShowcase
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => handleNavigateCategory(cat)}
              onSelectProduct={handleSelectProduct}
              onModalOpenChange={setIsModalOpen}
              onOpenTechnicalVisit={() => setIsTechnicalVisitOpen(true)}
            />
            <TechnicalVisitSection />
            <CommercialHighlights />
            <AboutSection />
            <RegionalCoverage />
            <QuoteBanner />
            <ContactSection />
          </>
        ) : (
          <>
            <ProductShowcase
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => handleNavigateCategory(cat)}
              onSelectProduct={handleSelectProduct}
              onModalOpenChange={setIsModalOpen}
              onOpenTechnicalVisit={() => setIsTechnicalVisitOpen(true)}
            />
            <TechnicalVisitSection />
            <QuoteBanner />
          </>
        )}
      </main>

      <Footer
        onNavigateCategory={handleNavigateCategory}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenOrderTracker={openOrderTracker}
      />
      {!hideFloatingWhatsApp && (
        <FloatingWhatsApp onOpenChat={() => setIsChatOpen(true)} />
      )}
      <SupportBotWidget
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onOpenConsultant={() => setIsConsultantOpen(true)}
      />
      <CartDrawer />
      <CheckoutModal />
      <OrderTrackerModal />
      {isTechnicalVisitOpen && (
        <TechnicalVisitModal onClose={() => setIsTechnicalVisitOpen(false)} />
      )}
      <IntelligentConsultantModal
        isOpen={isConsultantOpen}
        onClose={() => {
          setIsConsultantOpen(false);
          if (window.location.hash === '#consultor') {
            window.history.replaceState(null, '', '#inicio');
          }
        }}
        onSelectProduct={handleSelectProduct}
      />
      {isAdminOpen && (
        <AdminSettingsModal
          onClose={() => {
            setIsAdminOpen(false);
            if (window.location.hash === '#admin') {
              window.history.replaceState(null, '', '#inicio');
            }
          }}
        />
      )}
    </div>
  );
}
