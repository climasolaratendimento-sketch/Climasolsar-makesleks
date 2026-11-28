import { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import {
  Search,
  X,
  HelpCircle,
  ArrowRight,
  RotateCw,
  Wrench,
} from 'lucide-react';
import {
  CATEGORY_SECTIONS,
  CATALOG_ITEMS,
  CategoryId,
  CategoryMeta,
  CatalogItem,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { resolveProductLogistics } from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  DualPromoBanners,
  CircularCategoryStrip,
  FeaturedStoreBand,
} from './FeaturedStoreBand';
import { SpaceAdvisor } from './SpaceAdvisor';

const CategoryProductsView = lazy(() =>
  import('./CategoryProductsView').then((m) => ({
    default: m.CategoryProductsView,
  }))
);
const LazyProductCard = lazy(() =>
  import('./ProductCard').then((m) => ({
    default: m.ProductCard,
  }))
);
const ProductDetailModal = lazy(() =>
  import('./ProductDetailModal').then((m) => ({
    default: m.ProductDetailModal,
  }))
);

interface ProductShowcaseProps {
  selectedCategory: CategoryId | 'todos';
  onSelectCategory: (category: CategoryId | 'todos') => void;
  onSelectProduct?: (productId: string) => void;
  onModalOpenChange?: (isOpen: boolean) => void;
  onOpenTechnicalVisit?: () => void;
}

const CATEGORY_COUNTS: Record<CategoryId, number> = CATALOG_ITEMS.reduce(
  (acc, item) => {
    acc[item.categoryId] = (acc[item.categoryId] ?? 0) + 1;
    return acc;
  },
  {} as Record<CategoryId, number>
);

interface CategoryHubCardProps {
  category: CategoryMeta;
  itemCount: number;
  index: number;
  onEnterCategory: (categoryId: CategoryId) => void;
}

const EQUIPMENT_CATEGORY_IDS = new Set<CategoryId>([
  'climatizadores-portateis',
  'climatizadores-industriais',
]);

function CategoryHubCard({
  category,
  itemCount,
  index,
  onEnterCategory,
}: CategoryHubCardProps) {
  const is360Category = EQUIPMENT_CATEGORY_IDS.has(category.id);

  return (
    <article className="group h-full flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-[0_10px_28px_-14px_rgba(11,31,66,0.12)] hover:shadow-[0_22px_42px_-16px_rgba(11,31,66,0.18)] hover:border-[#1A4BB8]/40 hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 overflow-hidden">
      <button
        type="button"
        onClick={() => onEnterCategory(category.id)}
        className={`relative aspect-[4/3] w-full overflow-hidden border-b border-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1A4BB8] ${
          category.cardImageFit === 'contain' ? 'bg-[#F4F7FB]' : 'bg-slate-100'
        }`}
        aria-label={`Acessar categoria ${category.cardTitle}`}
      >
        <SafeImage
          src={category.cardImage}
          alt={category.cardTitle}
          priority={index < 3}
          className={
            category.cardImageFit === 'contain'
              ? 'w-full h-full object-contain p-5 transition-transform duration-300 ease-out group-hover:scale-[1.04]'
              : 'w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]'
          }
          fallbackTitle={category.cardTitle}
        />

        {is360Category && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B1F42]/90 text-white text-[11px] font-bold shadow-sm">
            <RotateCw className="w-3 h-3 text-[#F7B519]" aria-hidden="true" />
            <span>360°</span>
          </span>
        )}
      </button>

      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1A4BB8]">
          <span className="truncate">{category.subtitle}</span>
          <span className="shrink-0 text-slate-500 font-semibold tabular-nums">
            {itemCount} {itemCount === 1 ? 'item' : 'itens'}
          </span>
        </div>

        <h3 className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#0B1F42] tracking-tight leading-snug">
          <button
            type="button"
            onClick={() => onEnterCategory(category.id)}
            className="text-left hover:text-[#1A4BB8] transition-colors focus:outline-none focus-visible:underline"
          >
            {category.cardTitle}
          </button>
        </h3>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {category.description}
        </p>

        <div className="mt-auto pt-5">
          <button
            type="button"
            onClick={() => onEnterCategory(category.id)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F7FB] hover:bg-[#F7B519] border border-slate-200 hover:border-[#F7B519] text-[#0B1F42] text-xs sm:text-[13px] font-extrabold tracking-wide transition-all duration-200 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1A4BB8]"
          >
            <span>{is360Category ? 'VER EQUIPAMENTOS' : 'VER PEÇAS DA LINHA'}</span>
            <ArrowRight className="w-4 h-4 shrink-0 text-[#0B1F42]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
      {[0, 1, 2].map((n) => (
        <div
          key={n}
          className="bg-[#FBFDFF] rounded-2xl border border-[#C2D3E8] overflow-hidden"
        >
          <div className="aspect-[4/3] bg-[#D4E0EE]/60 animate-pulse" />
          <div className="p-6 space-y-3">
            <div className="h-3 w-24 bg-[#D4E0EE] rounded" />
            <div className="h-5 w-3/4 bg-[#D4E0EE] rounded" />
            <div className="h-10 w-full bg-[#E6EFFA] rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductShowcase({
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onModalOpenChange,
  onOpenTechnicalVisit,
}: ProductShowcaseProps) {
  const { productOverrides, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModalItem, setActiveModalItem] = useState<CatalogItem | null>(null);

  useEffect(() => {
    setSearchQuery('');
  }, [selectedCategory]);

  useEffect(() => {
    onModalOpenChange?.(Boolean(activeModalItem));
  }, [activeModalItem, onModalOpenChange]);

  const handleOpenProduct = (item: CatalogItem) => {
    if (onSelectProduct) {
      onSelectProduct(item.id);
    } else {
      setActiveModalItem(item);
    }
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearchActive = selectedCategory === 'todos' && trimmedQuery.length > 0;

  const homeSearchResults = useMemo(() => {
    if (!isSearchActive) return [];
    return CATALOG_ITEMS.filter((item) => {
      const log = resolveProductLogistics(item, productOverrides[item.id]);
      return (
        item.name.toLowerCase().includes(trimmedQuery) ||
        item.shortDescription.toLowerCase().includes(trimmedQuery) ||
        item.categoryLabel.toLowerCase().includes(trimmedQuery) ||
        item.subcategory.toLowerCase().includes(trimmedQuery) ||
        (item.brand && item.brand.toLowerCase().includes(trimmedQuery)) ||
        (item.model && item.model.toLowerCase().includes(trimmedQuery)) ||
        (item.power && item.power.toLowerCase().includes(trimmedQuery)) ||
        (log.code && log.code.toLowerCase().includes(trimmedQuery)) ||
        item.applicationHint.toLowerCase().includes(trimmedQuery)
      );
    });
  }, [isSearchActive, trimmedQuery, productOverrides]);

  return (
    <>
      <section
        id="nossos-produtos"
        className="scroll-mt-20 py-12 sm:py-16 bg-[#F4F7FB]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {selectedCategory === 'todos' ? (
            <>
              {/* 1. Dual Storefront Promo Banners */}
              <DualPromoBanners onSelectCategory={(cat) => onSelectCategory(cat)} />

              {/* 1b. Sleek Technical Visit & Maintenance Bar */}
              <div className="mb-10 sm:mb-12 rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-[0_10px_28px_-14px_rgba(11,31,66,0.1)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <span className="w-11 h-11 rounded-xl bg-[#FFF7DB] border border-[#F7B519]/60 text-[#0B1F42] flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5 text-[#1A4BB8]" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold text-[#1A4BB8] uppercase tracking-wider">
                      Assistência Técnica Autorizada Rotoplast
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#0B1F42] leading-snug mt-0.5">
                      Climatizador com defeito ou precisando de revisão? Solicite uma Visita Técnica
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Informe o defeito, sua cidade e se é com urgência — cai direto no nosso WhatsApp.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTechnicalVisit?.()}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs font-extrabold tracking-wide whitespace-nowrap shrink-0 shadow-xs transition-colors"
                >
                  <Wrench className="w-4 h-4 text-[#0B1F42] shrink-0" aria-hidden="true" />
                  <span>SOLICITAR VISITA TÉCNICA</span>
                </button>
              </div>

              {/* 2. Circular Quick-Access 9-Category Bar */}
              <CircularCategoryStrip
                onSelectCategory={(cat) => onSelectCategory(cat)}
              />

              {/* 3. Interactive Equipment / Parts Space Advisor */}
              <SpaceAdvisor
                onSelectCategory={(cat) => onSelectCategory(cat)}
                onOpenDetails={handleOpenProduct}
                onOpenTechnicalVisit={onOpenTechnicalVisit}
              />

              {/* 4. Catalog Hub Header + Search */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-8 pb-8 border-b border-slate-200/90">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold text-[#1A4BB8] uppercase tracking-wider">
                    Catálogo de Peças e Reposição
                  </p>
                  <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0B1F42] tracking-tight leading-[1.12] text-balance break-words">
                    PEÇAS ORIGINAIS POR DEPARTAMENTO
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                    Escolha o setor de reposição abaixo para consultar medidas,
                    calcular o frete pelo CEP e pedir direto no WhatsApp.
                  </p>
                </div>

                {/* Search Bar + Quick Help */}
                <div className="w-full lg:max-w-md space-y-3">
                  <label htmlFor="catalog-home-search" className="sr-only">
                    Pesquisar peça ou produto em todo o catálogo
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="catalog-home-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar peça: placa 1,50, motor S9, bomba 2500, hélice..."
                      className="w-full min-h-[46px] pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-[#0B1F42] placeholder:text-slate-400 focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15 shadow-2xs"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Limpar pesquisa"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#0B1F42] rounded-md"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#F4F7FB] text-[#1A4BB8] flex items-center justify-center shrink-0">
                        <HelpCircle className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <p className="text-xs font-semibold text-slate-700 leading-snug">
                        Não sabe o código ou medida da peça? Mande foto no WhatsApp.
                      </p>
                    </div>
                    <a
                      href={buildConfiguredWhatsAppUrl(
                        'Olá! Vim pelo site da Clima Solar e preciso de ajuda para identificar uma peça de climatizador.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>

              {isSearchActive ? (
                <div className="mt-9">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <p className="text-sm font-semibold text-[#384B65] tabular-nums">
                      {homeSearchResults.length}{' '}
                      {homeSearchResults.length === 1
                        ? 'item encontrado'
                        : 'itens encontrados'}{' '}
                      para &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[36px] text-xs font-bold text-[#1A4BB8] hover:text-[#0B1F42] hover:underline"
                    >
                      Voltar às 9 categorias
                    </button>
                  </div>

                  {homeSearchResults.length > 0 ? (
                    <Suspense fallback={<GridSkeleton />}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
                        {homeSearchResults.map((item, idx) => (
                          <LazyProductCard
                            key={item.id}
                            item={item}
                            index={idx}
                            onOpenDetails={handleOpenProduct}
                          />
                        ))}
                      </div>
                    </Suspense>
                  ) : (
                    <div className="p-8 sm:p-10 rounded-2xl border border-[#FDBA74] bg-[#FFF7ED] text-center shadow-[0_4px_16px_rgba(11,31,66,0.06)]">
                      <p className="text-lg font-extrabold text-[#7C2D12]">
                        Nenhum produto encontrado para &ldquo;{searchQuery}&rdquo;
                      </p>
                      <p className="mt-2 text-sm text-[#9A3412] max-w-lg mx-auto">
                        Nossa equipe verifica diretamente a disponibilidade do
                        climatizador ou peça pelo WhatsApp.
                      </p>
                      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-[12px] border border-[#C2D3E8] bg-white hover:bg-[#EEF4FC] text-sm font-bold text-[#0B1F42]"
                        >
                          Ver todas as 9 categorias
                        </button>
                        <a
                          href={buildConfiguredWhatsAppUrl(
                            `Olá! Vim pelo site da Clima Solar e estou procurando por: ${searchQuery}. Vocês poderiam verificar?`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold tracking-wide"
                        >
                          <WhatsAppIcon className="w-4 h-4 shrink-0" />
                          <span>CONSULTAR PELO WHATSAPP</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* 5. Parts-First Department Grid + Rotoplast Equipment Section */
                <div className="mt-9 space-y-12">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1F42] tracking-tight">
                        Peças, Placas, Motores e Manutenção
                      </h3>
                      <span className="text-xs font-bold text-[#1A4BB8]">
                        7 departamentos de reposição
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
                      {CATEGORY_SECTIONS.filter(
                        (cat) => !EQUIPMENT_CATEGORY_IDS.has(cat.id)
                      ).map((category, idx) => (
                        <CategoryHubCard
                          key={category.id}
                          category={category}
                          itemCount={CATEGORY_COUNTS[category.id] ?? 0}
                          index={idx}
                          onEnterCategory={(catId) => onSelectCategory(catId)}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-8 border-t border-slate-200/90">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                      <div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1F42] tracking-tight">
                          Equipamentos Completos Rotoplast
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                          Climatizadores portáteis e industriais completos com visualização em 360°
                        </p>
                      </div>
                      <span className="text-xs font-bold text-slate-500">
                        2 linhas autorizadas
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-7 items-stretch">
                      {CATEGORY_SECTIONS.filter((cat) =>
                        EQUIPMENT_CATEGORY_IDS.has(cat.id)
                      ).map((category, idx) => (
                        <CategoryHubCard
                          key={category.id}
                          category={category}
                          itemCount={CATEGORY_COUNTS[category.id] ?? 0}
                          index={idx + 7}
                          onEnterCategory={(catId) => onSelectCategory(catId)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <Suspense fallback={<GridSkeleton />}>
              <CategoryProductsView
                selectedCategory={selectedCategory}
                categoryCounts={CATEGORY_COUNTS}
                onSelectCategory={onSelectCategory}
                onOpenDetails={handleOpenProduct}
              />
            </Suspense>
          )}
        </div>
      </section>

      {/* 6. Blue Featured Storefront Band on Home */}
      {selectedCategory === 'todos' && !isSearchActive && (
        <FeaturedStoreBand
          onSelectCategory={(cat) => onSelectCategory(cat)}
          onOpenDetails={handleOpenProduct}
        />
      )}

      {activeModalItem && (
        <Suspense fallback={null}>
          <ProductDetailModal
            item={activeModalItem}
            onClose={() => setActiveModalItem(null)}
            onOpenProductPage={onSelectProduct}
          />
        </Suspense>
      )}
    </>
  );
}
