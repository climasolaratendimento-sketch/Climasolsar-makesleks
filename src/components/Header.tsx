import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Home,
  LayoutGrid,
  Wrench,
  Phone,
  Layers,
  Cog,
  Droplets,
  Search,
  ArrowRight,
  ShoppingBag,
  PackageCheck,
} from 'lucide-react';
import {
  CATEGORY_SECTIONS,
  CATALOG_ITEMS,
  COMPANY_INFO,
  CategoryId,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { useCart } from '../context/CartContext';
import {
  formatBRL,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeaderProps {
  selectedCategory: CategoryId | 'todos';
  onNavigateCategory: (
    category: CategoryId | 'todos',
    scrollToSectionId?: string
  ) => void;
  onSelectProduct?: (productId: string) => void;
  onMobileMenuChange?: (isOpen: boolean) => void;
  onOpenTechnicalVisit?: () => void;
  onOpenOrderTracker?: () => void;
}

const CATEGORY_COUNTS: Record<CategoryId, number> = CATALOG_ITEMS.reduce(
  (acc, item) => {
    acc[item.categoryId] = (acc[item.categoryId] ?? 0) + 1;
    return acc;
  },
  {} as Record<CategoryId, number>
);

const PARTS_CATEGORY_SET = new Set<CategoryId>([
  'placas-evaporativas',
  'motores',
  'bombas',
  'helices',
  'eletrica',
  'filtros-colmeias',
  'acessorios-manutencao',
]);

const NAV_ITEMS: Array<{
  label: string;
  category: CategoryId | 'todos';
  sectionId?: string;
  icon: typeof Home;
}> = [
  { label: 'Início', category: 'todos', sectionId: 'inicio', icon: Home },
  {
    label: 'Placas',
    category: 'placas-evaporativas',
    icon: Layers,
  },
  {
    label: 'Motores',
    category: 'motores',
    icon: Cog,
  },
  {
    label: 'Bombas',
    category: 'bombas',
    icon: Droplets,
  },
  {
    label: 'Peças & Linhas',
    category: 'todos',
    sectionId: 'nossos-produtos',
    icon: LayoutGrid,
  },
  {
    label: 'Visita Técnica',
    category: 'todos',
    sectionId: 'visita-tecnica',
    icon: Wrench,
  },
  { label: 'Contato', category: 'todos', sectionId: 'contato', icon: Phone },
];

export function Header({
  selectedCategory,
  onNavigateCategory,
  onSelectProduct,
  onMobileMenuChange,
  onOpenTechnicalVisit,
  onOpenOrderTracker,
}: HeaderProps) {
  const { defaultWhatsappUrl, productOverrides, buildConfiguredWhatsAppUrl } =
    useStoreConfig();
  const { totalQuantity, openCart } = useCart();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHomeSection, setActiveHomeSection] = useState<string>('inicio');
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onMobileMenuChange?.(mobileOpen);
  }, [mobileOpen, onMobileMenuChange]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      if (selectedCategory === 'todos') {
        const sections = [
          'contato',
          'sobre',
          'visita-tecnica',
          'nossos-produtos',
          'inicio',
        ];
        for (const id of sections) {
          const el = document.getElementById(id);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= 160) {
              setActiveHomeSection(id);
              break;
            }
          }
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [selectedCategory]);

  useEffect(() => {
    if (!mobileOpen && !catDropdownOpen && !searchFocused) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setCatDropdownOpen(false);
        setSearchFocused(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
      if (window.innerWidth < 1024) setCatDropdownOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
        setCatDropdownOpen(false);
        setSearchFocused(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [mobileOpen, catDropdownOpen, searchFocused]);

  const trimmedGlobalQuery = globalQuery.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!trimmedGlobalQuery) return [];
    return CATALOG_ITEMS.filter((item) => {
      const log = resolveProductLogistics(item, productOverrides[item.id]);
      return (
        item.name.toLowerCase().includes(trimmedGlobalQuery) ||
        item.categoryLabel.toLowerCase().includes(trimmedGlobalQuery) ||
        item.subcategory.toLowerCase().includes(trimmedGlobalQuery) ||
        item.shortDescription.toLowerCase().includes(trimmedGlobalQuery) ||
        (item.brand && item.brand.toLowerCase().includes(trimmedGlobalQuery)) ||
        (item.model && item.model.toLowerCase().includes(trimmedGlobalQuery)) ||
        (item.power && item.power.toLowerCase().includes(trimmedGlobalQuery)) ||
        (log.code && log.code.toLowerCase().includes(trimmedGlobalQuery))
      );
    }).slice(0, 8);
  }, [trimmedGlobalQuery, productOverrides]);

  const handleNavClick = (
    e: React.MouseEvent,
    category: CategoryId | 'todos',
    sectionId?: string
  ) => {
    e.preventDefault();
    setMobileOpen(false);
    setCatDropdownOpen(false);
    setSearchFocused(false);
    if (sectionId === 'visita-tecnica' && onOpenTechnicalVisit) {
      onOpenTechnicalVisit();
      return;
    }
    onNavigateCategory(category, sectionId);
  };

  const handleChooseSearchResult = (productId: string) => {
    setGlobalQuery('');
    setSearchFocused(false);
    setMobileOpen(false);
    onSelectProduct?.(productId);
  };

  const partsSections = useMemo(
    () => CATEGORY_SECTIONS.filter((c) => PARTS_CATEGORY_SET.has(c.id)),
    []
  );
  const equipmentSections = useMemo(
    () => CATEGORY_SECTIONS.filter((c) => !PARTS_CATEGORY_SET.has(c.id)),
    []
  );

  const showSearchResults = searchFocused && trimmedGlobalQuery.length > 0;

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 w-full transition-[background-color,box-shadow,border-color] duration-200 border-b ${
        scrolled
          ? 'bg-white/95 backdrop-blur-xl border-slate-200/90 shadow-[0_8px_28px_-10px_rgba(11,31,66,0.12)]'
          : 'bg-white/98 backdrop-blur-md border-slate-200/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3 lg:gap-5">
        {/* Zone 1: Brand Logo */}
        <a
          href="#inicio"
          onClick={(e) => handleNavClick(e, 'todos', 'inicio')}
          className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8] rounded-md"
          aria-label="Clima Solar Climatizadores - Início"
        >
          <img
            src={COMPANY_INFO.logoSrc}
            alt="Clima Solar Climatizadores"
            loading="eager"
            decoding="sync"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </a>

        {/* Zone 2: Clean Single-Line Parts-First Navigation */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-1 xl:gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isCategoryMatch =
              item.category !== 'todos' && selectedCategory === item.category;
            const isHomeSectionMatch =
              selectedCategory === 'todos' &&
              item.category === 'todos' &&
              item.sectionId === activeHomeSection;
            const isAllCategoriesDropdown =
              item.sectionId === 'nossos-produtos';
            const isActive =
              isCategoryMatch ||
              isHomeSectionMatch ||
              (isAllCategoriesDropdown &&
                selectedCategory !== 'todos' &&
                selectedCategory !== 'placas-evaporativas' &&
                selectedCategory !== 'motores' &&
                selectedCategory !== 'bombas');

            const href =
              item.category !== 'todos'
                ? `#categoria/${item.category}`
                : `#${item.sectionId ?? 'inicio'}`;

            if (isAllCategoriesDropdown) {
              return (
                <div key={item.label} className="relative">
                  <button
                    type="button"
                    aria-expanded={catDropdownOpen}
                    aria-haspopup="true"
                    onClick={() => {
                      setCatDropdownOpen((prev) => !prev);
                      setSearchFocused(false);
                    }}
                    className={`relative min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8] rounded-lg ${
                      isActive || catDropdownOpen
                        ? 'text-[#0B1F42] font-bold'
                        : 'text-slate-600 hover:text-[#0B1F42]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                        catDropdownOpen ? 'rotate-180 text-[#1A4BB8]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {(isActive || catDropdownOpen) && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 bottom-0.5 h-0.5 rounded-full bg-[#F7B519]"
                      />
                    )}
                  </button>

                  {catDropdownOpen && (
                    <div className="absolute left-0 top-full mt-2.5 w-80 rounded-2xl bg-white border border-slate-200/90 shadow-[0_20px_44px_-12px_rgba(11,31,66,0.22)] p-2.5 z-50">
                      <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-[#1A4BB8] uppercase tracking-wider">
                          Peças de Reposição
                        </span>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleNavClick(e, 'todos', 'nossos-produtos')
                          }
                          className="text-[11px] font-bold text-slate-600 hover:text-[#0B1F42]"
                        >
                          Ver catálogo
                        </button>
                      </div>
                      <div className="space-y-0.5 max-h-[65vh] overflow-y-auto">
                        {partsSections.map((cat) => {
                          const catActive = selectedCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setCatDropdownOpen(false);
                                onNavigateCategory(cat.id);
                              }}
                              className={`w-full min-h-[36px] px-3 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 text-xs font-semibold transition-colors ${
                                catActive
                                  ? 'bg-[#0B1F42] text-white font-bold'
                                  : 'text-slate-700 hover:bg-[#F4F7FB] hover:text-[#0B1F42]'
                              }`}
                            >
                              <span className="truncate">{cat.cardTitle}</span>
                              <span
                                className={`text-[11px] tabular-nums shrink-0 ${
                                  catActive ? 'text-[#F7B519]' : 'text-slate-400'
                                }`}
                              >
                                {CATEGORY_COUNTS[cat.id] ?? 0}
                              </span>
                            </button>
                          );
                        })}

                        <div className="px-2.5 pt-2.5 pb-1 mt-1 border-t border-slate-100">
                          <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                            Climatizadores Rotoplast
                          </span>
                        </div>
                        {equipmentSections.map((cat) => {
                          const catActive = selectedCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setCatDropdownOpen(false);
                                onNavigateCategory(cat.id);
                              }}
                              className={`w-full min-h-[36px] px-3 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 text-xs font-semibold transition-colors ${
                                catActive
                                  ? 'bg-[#0B1F42] text-white font-bold'
                                  : 'text-slate-700 hover:bg-[#F4F7FB] hover:text-[#0B1F42]'
                              }`}
                            >
                              <span className="truncate">{cat.cardTitle}</span>
                              <span
                                className={`text-[11px] tabular-nums shrink-0 ${
                                  catActive ? 'text-[#F7B519]' : 'text-slate-400'
                                }`}
                              >
                                {CATEGORY_COUNTS[cat.id] ?? 0}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <a
                key={item.label}
                href={href}
                onClick={(e) =>
                  handleNavClick(e, item.category, item.sectionId)
                }
                className={`relative min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8] rounded-lg ${
                  isActive
                    ? 'text-[#0B1F42] font-bold'
                    : item.sectionId === 'visita-tecnica'
                      ? 'text-[#1A4BB8] hover:text-[#0B1F42]'
                      : 'text-slate-600 hover:text-[#0B1F42]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2.5 bottom-0.5 h-0.5 rounded-full bg-[#F7B519]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Parts Search + Primary WhatsApp CTA + Mobile Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Desktop Global Search */}
          <div className="relative hidden md:block w-52 lg:w-56 xl:w-64">
            <label htmlFor="global-product-search" className="sr-only">
              Buscar peça, placa, motor ou modelo
            </label>
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="global-product-search"
              type="search"
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                setSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchMatches.length > 0) {
                  e.preventDefault();
                  handleChooseSearchResult(searchMatches[0].id);
                }
              }}
              placeholder="Buscar peça, placa 1,50, motor S9..."
              className="w-full min-h-[40px] pl-9 pr-7 py-1.5 rounded-xl border border-slate-200/80 bg-[#F4F7FB] text-xs font-medium text-[#0B1F42] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15 transition-colors"
            />
            {globalQuery && (
              <button
                type="button"
                onClick={() => setGlobalQuery('')}
                aria-label="Limpar busca"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0B1F42]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            {showSearchResults && (
              <div className="absolute right-0 top-full mt-2.5 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200/90 shadow-[0_20px_44px_-12px_rgba(11,31,66,0.22)] p-2 z-50">
                <div className="px-2.5 py-1.5 border-b border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-extrabold text-[#1A4BB8] uppercase tracking-wider">
                    Resultados ({searchMatches.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchFocused(false)}
                    className="font-bold text-slate-500 hover:text-[#0B1F42]"
                  >
                    Fechar
                  </button>
                </div>

                {searchMatches.length > 0 ? (
                  <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
                    {searchMatches.map((item) => {
                      const log = resolveProductLogistics(
                        item,
                        productOverrides[item.id]
                      );
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleChooseSearchResult(item.id)}
                          className="w-full p-2.5 hover:bg-[#F4F7FB] rounded-xl text-left flex items-center gap-3 transition-colors"
                        >
                          <span className="w-11 h-11 rounded-lg bg-[#F4F7FB] border border-slate-200/70 shrink-0 overflow-hidden flex items-center justify-center">
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-contain p-1"
                              fallbackTitle={item.name}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-bold text-[#1A4BB8] truncate">
                              {item.categoryLabel}
                              {log.code ? ` · Cód. ${log.code}` : ''}
                            </span>
                            <span className="block text-xs font-extrabold text-[#0B1F42] truncate">
                              {item.name}
                            </span>
                            <span className="block text-[11px] font-bold text-[#16A34A]">
                              {log.price !== null
                                ? formatBRL(log.price)
                                : 'Preço sob consulta · Calcular frete'}
                            </span>
                          </span>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3.5 text-center space-y-2.5">
                    <p className="text-xs font-bold text-[#0B1F42]">
                      Nenhum item encontrado para &ldquo;{globalQuery}&rdquo;
                    </p>
                    <a
                      href={buildConfiguredWhatsAppUrl(
                        `Olá! Procurei por "${globalQuery}" no site da Clima Solar e preciso de ajuda para encontrar a peça certa.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-bold"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span>Consultar no WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openCart}
            aria-label={`Abrir carrinho de compras (${totalQuantity} itens)`}
            className="relative min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F7FB] hover:bg-[#FFF4CC] border border-slate-200 hover:border-[#E5AD1B] text-[#0B1F42] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
          >
            <ShoppingBag className="w-4 h-4 text-[#1A4BB8] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Carrinho</span>
            {totalQuantity > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#1A4BB8] text-white text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums">
                {totalQuantity}
              </span>
            )}
          </button>

          <a
            href={defaultWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#0B1F42] hover:bg-[#1A4BB8] text-white text-xs font-bold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 shadow-sm hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1A4BB8]"
          >
            <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <WhatsAppIcon className="w-2.5 h-2.5" />
            </span>
            <span className="hidden xl:inline">WHATSAPP</span>
            <span className="xl:hidden">WHATSAPP</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#F4F7FB] border border-slate-200 text-[#0B1F42] hover:bg-slate-200/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer Navigation + Mobile Product Search */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="lg:hidden bg-white/98 backdrop-blur-xl border-t border-slate-200/90 px-4 py-4 shadow-[0_18px_40px_rgba(11,31,66,0.14)] max-h-[calc(100dvh-4.5rem)] overflow-y-auto"
        >
          {/* Mobile Search Input */}
          <div className="mb-3.5 relative">
            <label htmlFor="mobile-product-search" className="sr-only">
              Buscar peça ou produto no catálogo
            </label>
            <Search
              className="w-4 h-4 text-[#1A4BB8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="mobile-product-search"
              type="search"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Buscar peça, placa 1,50, motor S9, bomba..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-slate-200 bg-[#F4F7FB] text-base sm:text-sm font-medium text-[#0B1F42] placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
            />
            {globalQuery && (
              <button
                type="button"
                onClick={() => setGlobalQuery('')}
                aria-label="Limpar busca móvel"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#0B1F42]"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {trimmedGlobalQuery.length > 0 && (
              <div className="mt-2 rounded-xl bg-white border border-slate-200 p-2 space-y-1 max-h-60 overflow-y-auto shadow-lg">
                {searchMatches.length > 0 ? (
                  searchMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleChooseSearchResult(item.id)}
                      className="w-full p-2.5 rounded-lg hover:bg-[#F4F7FB] text-left flex items-center justify-between gap-2 text-xs font-bold text-[#0B1F42] transition-colors"
                    >
                      <span className="truncate">{item.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#1A4BB8] shrink-0" />
                    </button>
                  ))
                ) : (
                  <p className="p-2.5 text-xs text-slate-500">
                    Nenhum item encontrado para &ldquo;{globalQuery}&rdquo;.
                  </p>
                )}
              </div>
            )}
          </div>

          <nav
            aria-label="Navegação móvel"
            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                (item.category !== 'todos' &&
                  selectedCategory === item.category) ||
                (selectedCategory === 'todos' &&
                  item.category === 'todos' &&
                  item.sectionId === activeHomeSection);
              const href =
                item.category !== 'todos'
                  ? `#categoria/${item.category}`
                  : `#${item.sectionId ?? 'inicio'}`;
              return (
                <a
                  key={item.label}
                  href={href}
                  onClick={(e) =>
                    handleNavClick(e, item.category, item.sectionId)
                  }
                  className={`min-h-[44px] flex items-center justify-between gap-1.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-[#0B1F42] text-white shadow-xs'
                      : item.sectionId === 'visita-tecnica'
                        ? 'bg-[#FFF7DB] text-[#0B1F42] border border-[#F7B519]/60'
                        : 'bg-[#F4F7FB] hover:bg-slate-100 text-[#0B1F42] border border-slate-200/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#F7B519]' : 'text-[#1A4BB8]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ChevronRight
                    className="w-3.5 h-3.5 opacity-55 shrink-0"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </nav>

          <div className="mt-4 pt-3.5 border-t border-slate-200">
            <p className="text-[11px] font-bold text-[#1A4BB8] uppercase tracking-wider mb-2">
              Departamentos de Peças e Equipamentos
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {CATEGORY_SECTIONS.map((cat) => {
                const catActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigateCategory(cat.id);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left text-xs font-semibold truncate transition-colors ${
                      catActive
                        ? 'bg-[#1A4BB8] border-[#1A4BB8] text-white'
                        : 'bg-[#F4F7FB] hover:bg-white border-slate-200 text-[#0B1F42]'
                    }`}
                  >
                    {cat.navLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-200 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openCart();
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#1A4BB8] text-white text-xs font-extrabold"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Carrinho ({totalQuantity})</span>
              </button>

              {onOpenOrderTracker && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenOrderTracker();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#F4F7FB] border border-slate-200 text-[#0B1F42] text-xs font-extrabold"
                >
                  <PackageCheck className="w-4 h-4 text-[#1A4BB8] shrink-0" aria-hidden="true" />
                  <span>Meus Pedidos</span>
                </button>
              )}
            </div>

            <a
              href={defaultWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-extrabold tracking-wide transition-colors shadow-[0_6px_18px_rgba(22,163,74,0.28)]"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>PEDIR PEÇA NO WHATSAPP</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
