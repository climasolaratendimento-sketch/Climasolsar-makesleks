import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  X,
  Award,
  ArrowLeft,
  ChevronRight,
  RotateCw,
  ArrowUpDown,
  Scale,
} from 'lucide-react';
import {
  CATEGORY_SECTIONS,
  CATALOG_ITEMS,
  CategoryId,
  CategoryMeta,
  CatalogItem,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import {
  buildWhatsAppPurchaseMessage,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { WhatsAppIcon } from './WhatsAppIcon';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';
import { useToast } from './ToastProvider';

interface CategoryProductsViewProps {
  selectedCategory: CategoryId;
  categoryCounts: Record<CategoryId, number>;
  onSelectCategory: (category: CategoryId | 'todos') => void;
  onOpenDetails: (item: CatalogItem) => void;
}

type SortOption = 'default' | 'az' | 'za';

export function CategoryProductsView({
  selectedCategory,
  categoryCounts,
  onSelectCategory,
  onOpenDetails,
}: CategoryProductsViewProps) {
  const { showToast } = useToast();
  const { productOverrides, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('todas');
  const [plateThickness, setPlateThickness] = useState<'todas' | '10' | '15' | '20'>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [compareItems, setCompareItems] = useState<CatalogItem[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  useEffect(() => {
    setSelectedSubcategory('todas');
    setPlateThickness('todas');
    setSearchQuery('');
    setSortBy('default');
    setCompareItems([]);
    setIsCompareModalOpen(false);
  }, [selectedCategory]);

  const toggleCompare = (item: CatalogItem) => {
    const exists = compareItems.some((p) => p.id === item.id);
    if (exists) {
      setCompareItems((prev) => prev.filter((p) => p.id !== item.id));
      return;
    }

    const next = compareItems.length >= 2 ? [compareItems[1], item] : [...compareItems, item];
    setCompareItems(next);
    showToast({
      title:
        next.length === 2
          ? '2 modelos prontos para comparar!'
          : `${item.name} adicionado à comparação`,
      description:
        next.length === 2
          ? 'Clique em "Comparar lado a lado" na barra roxa.'
          : 'Selecione mais 1 produto para comparar especificações.',
      variant: next.length === 2 ? 'success' : 'info',
    });
  };

  const activeCategoryMeta: CategoryMeta | null = useMemo(
    () => CATEGORY_SECTIONS.find((c) => c.id === selectedCategory) ?? null,
    [selectedCategory]
  );

  const categoryItems = useMemo(
    () => CATALOG_ITEMS.filter((item) => item.categoryId === selectedCategory),
    [selectedCategory]
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearchActive = trimmedQuery.length > 0;

  const filteredItems = useMemo(() => {
    const base = categoryItems.filter((item) => {
      const matchesSubcategory =
        selectedSubcategory === 'todas' ||
        item.subcategory === selectedSubcategory;
      if (!matchesSubcategory) return false;

      if (selectedCategory === 'placas-evaporativas' && plateThickness !== 'todas') {
        const needle = `0,${plateThickness}`;
        if (!item.name.includes(needle) && !item.model?.includes(needle)) {
          return false;
        }
      }

      if (!trimmedQuery) return true;
      const log = resolveProductLogistics(item, productOverrides[item.id]);
      return (
        item.name.toLowerCase().includes(trimmedQuery) ||
        item.shortDescription.toLowerCase().includes(trimmedQuery) ||
        item.subcategory.toLowerCase().includes(trimmedQuery) ||
        (item.brand && item.brand.toLowerCase().includes(trimmedQuery)) ||
        (item.model && item.model.toLowerCase().includes(trimmedQuery)) ||
        (item.power && item.power.toLowerCase().includes(trimmedQuery)) ||
        (log.code && log.code.toLowerCase().includes(trimmedQuery)) ||
        item.applicationHint.toLowerCase().includes(trimmedQuery)
      );
    });

    if (sortBy === 'az') {
      return [...base].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }
    if (sortBy === 'za') {
      return [...base].sort((a, b) => b.name.localeCompare(a.name, 'pt-BR'));
    }
    return base;
  }, [
    categoryItems,
    selectedCategory,
    selectedSubcategory,
    plateThickness,
    trimmedQuery,
    sortBy,
    productOverrides,
  ]);

  if (!activeCategoryMeta) return null;

  const subcategoriesToShow =
    selectedSubcategory === 'todas'
      ? activeCategoryMeta.subcategories
      : [selectedSubcategory];

  return (
    <div>
      {/* Store Breadcrumb + Back to Categories Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200/90">
        <nav
          aria-label="Localização na loja"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500"
        >
          <button
            type="button"
            onClick={() => onSelectCategory('todos')}
            className="min-h-[36px] px-1 hover:text-[#1A4BB8] transition-colors"
          >
            Início
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onSelectCategory('todos')}
            className="min-h-[36px] px-1 hover:text-[#1A4BB8] transition-colors"
          >
            Categorias
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="font-bold text-[#0B1F42]">
            {activeCategoryMeta.cardTitle}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => onSelectCategory('todos')}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-[#FFF4CC] border border-slate-200 hover:border-[#E5AD1B] text-xs font-bold text-[#0B1F42] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#1A4BB8] shrink-0" aria-hidden="true" />
          <span>Voltar às Categorias</span>
        </button>
      </div>

      {/* Quick Switcher Between the 9 Exclusive Categories */}
      <div
        role="tablist"
        aria-label="Alternar categoria"
        className="mt-5 flex lg:flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          role="tab"
          aria-selected={false}
          onClick={() => onSelectCategory('todos')}
          className="min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-xl text-[#0B1F42] bg-[#F4F7FB] hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
        >
          Todas
        </button>
        {CATEGORY_SECTIONS.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                isActive
                  ? 'bg-[#0B1F42] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F42] hover:bg-[#F4F7FB]'
              }`}
            >
              {cat.navLabel} ({categoryCounts[cat.id] ?? 0})
            </button>
          );
        })}
      </div>

      {/* Exclusive Department Header Banner */}
      <div className="mt-6 rounded-3xl overflow-hidden border border-slate-200/90 shadow-[0_18px_40px_-16px_rgba(11,31,66,0.16)] bg-white">
        <div className="p-6 sm:p-8 bg-gradient-to-br from-[#07142B] via-[#0E2756] to-[#173E85] text-white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="min-w-0">
              {(activeCategoryMeta.featuredBrand ||
                activeCategoryMeta.id === 'climatizadores-portateis' ||
                activeCategoryMeta.id === 'climatizadores-industriais') && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-2.5">
                  {activeCategoryMeta.featuredBrand && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F7B519]">
                      <Award
                        className="w-4 h-4 text-[#F7B519] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{activeCategoryMeta.featuredBrand}</span>
                    </div>
                  )}
                  {(activeCategoryMeta.id === 'climatizadores-portateis' ||
                    activeCategoryMeta.id === 'climatizadores-industriais') && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                      <RotateCw className="w-3.5 h-3.5 text-[#F7B519] shrink-0" aria-hidden="true" />
                      <span>Visualização 360° nos equipamentos</span>
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-[1.45rem] sm:text-3xl lg:text-[2.35rem] font-extrabold text-white tracking-tight leading-tight break-words">
                  {activeCategoryMeta.title}
                </h1>
                <span className="text-sm font-bold text-[#F7B519] tabular-nums whitespace-nowrap">
                  ({filteredItems.length}{' '}
                  {filteredItems.length === 1 ? 'item' : 'itens'})
                </span>
              </div>

              <p className="mt-2.5 text-sm sm:text-base text-slate-200/90 max-w-3xl leading-relaxed">
                {activeCategoryMeta.description}
              </p>
            </div>

            <a
              href={buildConfiguredWhatsAppUrl(activeCategoryMeta.whatsappText)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full lg:w-auto min-h-[46px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 shadow-md hover:-translate-y-0.5 active:translate-y-0"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>FALAR NO WHATSAPP</span>
            </a>
          </div>
        </div>

        {/* Filters, Sorting & Search Inside Category */}
        <div className="p-4 sm:px-8 sm:py-5 bg-white border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-2.5 min-w-0">
            {activeCategoryMeta.subcategories.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0B1F42] mr-1">
                  Linha / Subcategoria:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSubcategory('todas')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                    selectedSubcategory === 'todas'
                      ? 'bg-[#1A4BB8] border-[#1A4BB8] text-white shadow-2xs'
                      : 'bg-white border-[#B5C9E2] text-[#384B65] hover:text-[#0B1F42] hover:border-[#1A4BB8]/50'
                  }`}
                >
                  Todas
                </button>
                {activeCategoryMeta.subcategories.map((sub) => {
                  const active = selectedSubcategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSelectedSubcategory(sub)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors text-left sm:whitespace-nowrap ${
                        active
                          ? 'bg-[#1A4BB8] border-[#1A4BB8] text-white shadow-2xs'
                          : 'bg-white border-[#B5C9E2] text-[#384B65] hover:text-[#0B1F42] hover:border-[#1A4BB8]/50'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            )}

            {activeCategoryMeta.id === 'placas-evaporativas' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0B1F42] mr-1">
                  Espessura:
                </span>
                {[
                  { id: 'todas' as const, label: 'Todas' },
                  { id: '10' as const, label: '10 cm (Onda Baixa)' },
                  { id: '15' as const, label: '15 cm (Pintada)' },
                  { id: '20' as const, label: '20 cm (Pintada)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlateThickness(opt.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                      plateThickness === opt.id
                        ? 'bg-[#6D28D9] border-[#5B21B6] text-white shadow-2xs'
                        : 'bg-white border-[#B5C9E2] text-[#384B65] hover:text-[#0B1F42]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search + Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <div className="relative w-full sm:w-64">
              <label htmlFor="category-search" className="sr-only">
                Buscar dentro de {activeCategoryMeta.cardTitle}
              </label>
              <Search
                className="w-4 h-4 text-[#1A4BB8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="category-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Buscar em ${activeCategoryMeta.navLabel}...`}
                className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl border border-[#B5C9E2] bg-white text-base sm:text-sm text-[#0B1F42] placeholder:text-[#52647C] focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca na categoria"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#384B65] hover:text-[#0B1F42]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="relative shrink-0">
              <label htmlFor="category-sort" className="sr-only">
                Ordenar produtos
              </label>
              <ArrowUpDown
                className="w-3.5 h-3.5 text-[#1A4BB8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="category-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full sm:w-auto min-h-[44px] pl-8 pr-7 py-2 rounded-xl border border-[#B5C9E2] bg-white text-base sm:text-xs font-bold text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
              >
                <option value="default">Ordem da linha</option>
                <option value="az">Nome A – Z</option>
                <option value="za">Nome Z – A</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Comparison Bar */}
      {compareItems.length > 0 && (
        <div className="mt-5 p-3.5 sm:px-5 rounded-2xl bg-[#F3EFFE] border border-[#8B5CF6] shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold text-[#2E1065]">
            <Scale className="w-4 h-4 text-[#6D28D9] shrink-0" aria-hidden="true" />
            <span>Comparando ({compareItems.length}/2):</span>
            {compareItems.map((ci) => (
              <span
                key={ci.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#C4B5FD] text-[#0B1F42]"
              >
                <span className="truncate max-w-[140px]">{ci.name}</span>
                <button
                  type="button"
                  onClick={() => toggleCompare(ci)}
                  aria-label={`Remover ${ci.name} da comparação`}
                  className="text-[#52647C] hover:text-[#0B1F42]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareItems([])}
              className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold text-[#4C1D95] hover:text-[#2E1065]"
            >
              Limpar
            </button>
            <button
              type="button"
              disabled={compareItems.length < 2}
              onClick={() => setIsCompareModalOpen(true)}
              className={`min-h-[38px] px-4 py-1.5 rounded-[10px] text-xs font-extrabold transition-colors whitespace-nowrap ${
                compareItems.length === 2
                  ? 'bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-xs'
                  : 'bg-[#E5ECF4] text-[#7A8CA5] cursor-not-allowed'
              }`}
            >
              {compareItems.length === 2
                ? 'Comparar lado a lado'
                : 'Selecione mais 1 item'}
            </button>
          </div>
        </div>
      )}

      {/* Products Grid Exclusively for Selected Category */}
      <div className="mt-8">
        {filteredItems.length > 0 ? (
          isSearchActive || sortBy !== 'default' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
              {filteredItems.map((item, idx) => (
                <ProductCard
                  key={item.id}
                  item={item}
                  index={idx}
                  onOpenDetails={onOpenDetails}
                  compareSelected={compareItems.some((c) => c.id === item.id)}
                  onToggleCompare={toggleCompare}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-12">
              {subcategoriesToShow.map((subcatName) => {
                const subItems = filteredItems.filter(
                  (item) => item.subcategory === subcatName
                );
                if (subItems.length === 0) return null;

                return (
                  <div key={subcatName}>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-6 border-b border-[#C2D3E8]">
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#0B1F42] tracking-tight">
                        {subcatName}
                      </h2>
                      <span className="text-xs font-bold text-[#384B65] tabular-nums">
                        {subItems.length}{' '}
                        {subItems.length === 1 ? 'modelo' : 'modelos'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
                      {subItems.map((item, idx) => (
                        <ProductCard
                          key={item.id}
                          item={item}
                          index={idx}
                          onOpenDetails={onOpenDetails}
                          compareSelected={compareItems.some(
                            (c) => c.id === item.id
                          )}
                          onToggleCompare={toggleCompare}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="p-8 sm:p-10 rounded-2xl border border-[#FDBA74] bg-[#FFF7ED] text-center shadow-[0_4px_16px_rgba(11,31,66,0.06)]">
            <p className="text-lg font-extrabold text-[#7C2D12]">
              Nenhum modelo encontrado com esse filtro
            </p>
            <p className="mt-2 text-sm text-[#9A3412] max-w-lg mx-auto">
              Limpe os filtros ou consulte nossa equipe diretamente pelo WhatsApp
              para verificar modelos e medidas sob encomenda.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSubcategory('todas');
                  setPlateThickness('todas');
                  setSortBy('default');
                }}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-[12px] border border-[#C2D3E8] bg-white hover:bg-[#EEF4FC] text-sm font-bold text-[#0B1F42]"
              >
                Limpar filtros
              </button>
              <a
                href={buildConfiguredWhatsAppUrl(activeCategoryMeta.whatsappText)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>CONSULTAR PELO WHATSAPP</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison Modal */}
      {isCompareModalOpen && compareItems.length === 2 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0B1F42]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Comparação de produtos"
          onClick={() => setIsCompareModalOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl bg-[#FBFDFF] rounded-2xl border border-[#C2D3E8] shadow-2xl overflow-y-auto max-h-[90dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1A4BB8] via-[#6D28D9] to-[#F7B519]" />
            <div className="px-5 py-4 border-b border-[#D4E0EE] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#6D28D9]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#0B1F42]">
                  Comparação lado a lado
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCompareModalOpen(false)}
                aria-label="Fechar comparação"
                className="w-10 h-10 rounded-full bg-[#F3EFFE] hover:bg-[#E7DDFD] border border-[#C4B5FD] text-[#2E1065] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {compareItems.map((ci) => (
                <div
                  key={ci.id}
                  className="rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] p-4 flex flex-col"
                >
                  <div className="aspect-[4/3] rounded-lg bg-white border border-[#D4E0EE] overflow-hidden mb-3">
                    <SafeImage
                      src={ci.image}
                      alt={ci.imageAlt}
                      className={
                        ci.imageFit === 'contain'
                          ? 'w-full h-full object-contain p-3'
                          : 'w-full h-full object-cover object-center'
                      }
                      fallbackTitle={ci.name}
                    />
                  </div>
                  <p className="text-[11px] font-bold text-[#1A4BB8]">
                    {ci.subcategory}
                  </p>
                  <h4 className="text-base font-extrabold text-[#0B1F42] mt-0.5">
                    {ci.name}
                  </h4>
                  <p className="text-xs text-[#384B65] mt-1.5">
                    {ci.shortDescription}
                  </p>

                  <dl className="mt-3 pt-3 border-t border-[#D4E0EE] space-y-1.5 text-xs">
                    {ci.brand && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52647C]">Marca</dt>
                        <dd className="font-bold text-[#0B1F42] text-right">
                          {ci.brand}
                        </dd>
                      </div>
                    )}
                    {ci.power && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52647C]">Potência</dt>
                        <dd className="font-bold text-[#0B1F42] text-right tabular-nums">
                          {ci.power}
                        </dd>
                      </div>
                    )}
                    {ci.voltage && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#52647C]">Voltagem</dt>
                        <dd className="font-bold text-[#0B1F42] text-right tabular-nums">
                          {ci.voltage}
                        </dd>
                      </div>
                    )}
                    {ci.specs?.map((s) => (
                      <div
                        key={`${ci.id}-${s.label}`}
                        className="flex justify-between gap-2"
                      >
                        <dt className="text-[#52647C]">{s.label}</dt>
                        <dd className="font-bold text-[#0B1F42] text-right tabular-nums">
                          {s.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-auto pt-4 flex flex-col gap-2">
                    <a
                      href={buildConfiguredWhatsAppUrl(
                        buildWhatsAppPurchaseMessage({
                          item: ci,
                          logistics: resolveProductLogistics(
                            ci,
                            productOverrides[ci.id]
                          ),
                          quantity: 1,
                        })
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[10px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span>COMPRAR PELO WHATSAPP</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCompareModalOpen(false);
                        onOpenDetails(ci);
                      }}
                      className="min-h-[38px] px-4 py-1.5 rounded-[10px] bg-[#F3EFFE] hover:bg-[#E7DDFD] border border-[#C4B5FD] text-[#2E1065] text-xs font-bold"
                    >
                      Ver produto e frete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
