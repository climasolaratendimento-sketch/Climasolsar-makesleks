import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, RotateCw, Truck, ShoppingBag, Plus } from 'lucide-react';
import {
  CATEGORY_SECTIONS,
  CATALOG_ITEMS,
  CategoryId,
  CatalogItem,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { useCart } from '../context/CartContext';
import {
  buildWhatsAppPurchaseMessage,
  formatBRL,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';

interface DualPromoBannersProps {
  onSelectCategory: (category: CategoryId) => void;
}

export function DualPromoBanners({ onSelectCategory }: DualPromoBannersProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 mb-8 sm:mb-10">
      {/* Banner 1: Placas Evaporativas Evapor Clima */}
      <div className="group relative rounded-3xl overflow-hidden border border-[#1A4BB8]/30 bg-gradient-to-br from-[#0B1F42] via-[#13387D] to-[#1A4BB8] text-white shadow-[0_18px_38px_-14px_rgba(11,31,66,0.32)] min-h-[210px] sm:min-h-[232px] flex items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-[#F7B519]/25 blur-3xl"
        />

        <div className="relative z-10 w-full grid grid-cols-1 min-[420px]:grid-cols-12 items-center gap-3 sm:gap-4 p-6 lg:p-7">
          <div className="min-[420px]:col-span-7 space-y-2.5 sm:space-y-3">
            <p className="text-[11px] font-bold tracking-wider text-[#F7B519] uppercase">
              Evapor Clima · Reposição Direta
            </p>
            <h3 className="text-lg md:text-xl xl:text-2xl font-extrabold leading-tight tracking-tight text-white">
              Placas Evaporativas{' '}
              <span className="text-[#FFCA3A]">10, 15 e 20 cm</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-200/90 leading-snug max-w-xs hidden lg:block">
              Colmeias pintadas e onda baixa com medidas exatas, alta absorção e envio rápido.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onSelectCategory('placas-evaporativas')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs font-extrabold tracking-wide shadow-sm transition-transform duration-200 group-hover:translate-x-0.5 whitespace-nowrap"
              >
                <span>VER PLACAS EVAPORATIVAS</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="min-[420px]:col-span-5 flex items-center justify-center min-[420px]:justify-end gap-2 relative">
            <img
              src="/assets/evaporclima/placa-evaporativa-pintada-1-50-x-0-60-x-0-15.jpg"
              alt="Placa Evaporativa Evapor Clima 1,50 x 0,60 x 0,15"
              loading="eager"
              decoding="async"
              className="w-32 md:w-36 xl:w-44 h-36 md:h-40 xl:h-44 object-contain rounded-2xl bg-white/95 p-2 drop-shadow-[0_14px_22px_rgba(7,16,36,0.52)] transition-transform duration-300 group-hover:scale-[1.04]"
            />
          </div>
        </div>
      </div>

      {/* Banner 2: Motores S9, Bombas Submersas & Placas Eletrônicas */}
      <div className="group relative rounded-3xl overflow-hidden border border-[#0B1F42]/50 bg-gradient-to-br from-[#07142B] via-[#0E2855] to-[#173D82] text-white shadow-[0_18px_38px_-14px_rgba(7,20,43,0.38)] min-h-[210px] sm:min-h-[232px] flex items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -bottom-10 w-64 h-64 rounded-full bg-[#2563EB]/30 blur-3xl"
        />

        <div className="relative z-10 w-full grid grid-cols-1 min-[420px]:grid-cols-12 items-center gap-3 sm:gap-4 p-6 lg:p-7">
          <div className="min-[420px]:col-span-5 flex items-center justify-center min-[420px]:justify-start gap-2 order-2 min-[420px]:order-1">
            <img
              src="/assets/evaporclima/motor-s9-1-5cv.jpg"
              alt="Motor S9 para Climatizador Industrial"
              loading="eager"
              decoding="async"
              className="w-28 md:w-32 xl:w-36 h-32 md:h-36 object-contain rounded-2xl bg-white/95 p-2 drop-shadow-[0_14px_24px_rgba(4,12,28,0.55)] transition-transform duration-300 group-hover:scale-[1.04]"
            />
            <img
              src="/assets/evaporclima/bomba-dagua-2-500-a-2-500.jpg"
              alt="Bomba de Água Submersa 2500 L/h"
              loading="eager"
              decoding="async"
              className="hidden xl:block w-24 h-28 object-contain rounded-xl bg-white/95 p-1.5 drop-shadow-[0_10px_18px_rgba(4,12,28,0.45)] -ml-3 transition-transform duration-300 group-hover:-translate-y-1"
            />
          </div>

          <div className="min-[420px]:col-span-7 space-y-2.5 sm:space-y-3 min-[420px]:text-right flex flex-col items-start min-[420px]:items-end order-1 min-[420px]:order-2">
            <p className="text-[11px] font-bold tracking-wider text-[#F7B519] uppercase">
              Linha Elétrica e Hidráulica
            </p>
            <h3 className="text-lg md:text-xl xl:text-2xl font-extrabold leading-tight tracking-tight text-white">
              Motores S9, Bombas e{' '}
              <span className="text-[#FFCA3A]">Placas Eletrônicas</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-200/90 leading-snug max-w-xs hidden lg:block">
              Peças originais para manutenção de portáteis e industriais com frete calculado no site.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectCategory('motores')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs font-extrabold tracking-wide shadow-sm transition-transform duration-200 group-hover:-translate-x-0.5 whitespace-nowrap"
              >
                <span>VER MOTORES E BOMBAS</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#0B1F42]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CircularCategoryStripProps {
  onSelectCategory: (category: CategoryId) => void;
}

export function CircularCategoryStrip({
  onSelectCategory,
}: CircularCategoryStripProps) {
  const railRef = useRef<HTMLDivElement | null>(null);

  const scrollRail = (direction: 'left' | 'right') => {
    if (!railRef.current) return;
    const distance = direction === 'left' ? -280 : 280;
    railRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <div className="mb-10 sm:mb-12">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1F42] tracking-tight">
            Navegue por Departamento
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Acesso rápido às 7 linhas de peças e climatizadores Rotoplast
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollRail('left')}
            aria-label="Rolar categorias para a esquerda"
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-white hover:bg-[#F7B519] border border-slate-200 text-[#0B1F42] shadow-2xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail('right')}
            aria-label="Rolar categorias para a direita"
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-white hover:bg-[#F7B519] border border-slate-200 text-[#0B1F42] shadow-2xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        className="flex items-start justify-start xl:justify-between gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory py-2 px-1 w-full scroll-smooth"
      >
        {CATEGORY_SECTIONS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className="group snap-start flex flex-col items-center text-center w-[90px] sm:w-[106px] shrink-0 focus:outline-none"
          >
            <span className="block w-[76px] h-[76px] sm:w-24 sm:h-24 rounded-full bg-white border border-slate-200/90 shadow-[0_8px_20px_-8px_rgba(11,31,66,0.12)] group-hover:border-[#F7B519] group-hover:ring-4 group-hover:ring-[#F7B519]/20 group-hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-center">
              <SafeImage
                src={cat.cardImage}
                alt={cat.cardTitle}
                className={
                  cat.cardImageFit === 'contain'
                    ? 'w-full h-full object-contain p-3 transition-transform duration-300 group-hover:scale-105'
                    : 'w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105'
                }
                fallbackTitle={cat.navLabel}
              />
            </span>
            <span className="mt-2.5 text-xs font-semibold text-slate-700 group-hover:text-[#0B1F42] leading-snug line-clamp-2">
              {cat.navLabel}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

type SpotlightTabId =
  | 'mais-procuradas'
  | 'placas'
  | 'motores-bombas'
  | 'eletrica-helices'
  | 'climatizadores';

const SPOTLIGHT_COLLECTIONS: Record<
  SpotlightTabId,
  { label: string; ctaCategory: CategoryId; ids: string[] }
> = {
  'mais-procuradas': {
    label: 'Peças Mais Procuradas',
    ctaCategory: 'placas-evaporativas',
    ids: [
      'evaporclima-150-060-015',
      'motor-s9-1-5cv',
      'bomba-rotoplast-2500',
      'eletrica-controles',
      'helice-portatil-rotoplast',
      'colmeias-rotoplast-sob-medida',
    ],
  },
  placas: {
    label: 'Placas Evaporativas',
    ctaCategory: 'placas-evaporativas',
    ids: [
      'evaporclima-120-060-015',
      'evaporclima-135-060-015',
      'evaporclima-150-060-015',
      'evaporclima-180-060-015',
      'evaporclima-onda-baixa-068',
      'evaporclima-onda-baixa-086',
    ],
  },
  'motores-bombas': {
    label: 'Motores e Bombas',
    ctaCategory: 'motores',
    ids: [
      'motor-s9-1-0cv',
      'motor-s9-1-5cv',
      'motor-s9-2-0cv',
      'motor-portatil-rotoplast',
      'bomba-rotoplast-2500',
      'bomba-evaporclima-3500',
    ],
  },
  'eletrica-helices': {
    label: 'Elétrica e Hélices',
    ctaCategory: 'eletrica',
    ids: [
      'eletrica-controles',
      'eletrica-placas-portateis',
      'eletrica-inversor-quadro-touch',
      'helice-portatil-rotoplast',
      'helice-industrial-rotoplast',
      'aces-pecas-reposicao-geral',
    ],
  },
  climatizadores: {
    label: 'Climatizadores',
    ctaCategory: 'climatizadores-portateis',
    ids: [
      'roto-42-portatil',
      'roto-52-portatil',
      'roto-55-portatil',
      'roto-70-touch',
      'roto-95-touch',
      'roto-140-confort-touch',
    ],
  },
};

interface FeaturedStoreBandProps {
  onSelectCategory: (category: CategoryId) => void;
  onOpenDetails: (item: CatalogItem) => void;
}

export function FeaturedStoreBand({
  onSelectCategory,
  onOpenDetails,
}: FeaturedStoreBandProps) {
  const { productOverrides, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [activeCollection, setActiveCollection] =
    useState<SpotlightTabId>('mais-procuradas');
  const [startIndex, setStartIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(3);

  useEffect(() => {
    const updateCardsPerView = () => {
      if (window.innerWidth >= 1024) {
        setCardsPerView(3);
      } else if (window.innerWidth >= 640) {
        setCardsPerView(2);
      } else {
        setCardsPerView(1);
      }
    };
    updateCardsPerView();
    window.addEventListener('resize', updateCardsPerView);
    return () => window.removeEventListener('resize', updateCardsPerView);
  }, []);

  const currentCollection = SPOTLIGHT_COLLECTIONS[activeCollection];
  const spotlightItems = currentCollection.ids
    .map((id) => CATALOG_ITEMS.find((item) => item.id === id))
    .filter((item): item is CatalogItem => Boolean(item));

  const effectiveCount = Math.min(cardsPerView, spotlightItems.length || 1);
  const maxStart = Math.max(0, spotlightItems.length - effectiveCount);
  const safeStart = Math.min(startIndex, maxStart);

  const handleSelectCollection = (tab: SpotlightTabId) => {
    setActiveCollection(tab);
    setStartIndex(0);
  };

  const handlePrev = () => {
    setStartIndex((prev) => (prev <= 0 ? maxStart : prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev >= maxStart ? 0 : prev + 1));
  };

  const visibleItems = spotlightItems.slice(safeStart, safeStart + effectiveCount);

  return (
    <section
      aria-label="Peças e destaques Clima Solar"
      className="py-14 sm:py-20 bg-gradient-to-br from-[#07142B] via-[#0C234B] to-[#143A7A] text-white relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
          {/* Left Editorial Callout + Interactive Filter Tabs */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#F7B519] uppercase">
                Reposição Campeã de Pedidos
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-[1.12] text-balance">
                PEÇAS MAIS PROCURADAS NA CLIMA SOLAR
              </h2>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Filtre por tipo de peça para consultar medidas, calcular frete pelo
              CEP e fechar direto no WhatsApp — ou confira a linha Rotoplast completa.
            </p>

            {/* Interactive Spotlight Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filtrar destaques"
              className="flex flex-wrap gap-1.5"
            >
              {(Object.keys(SPOTLIGHT_COLLECTIONS) as SpotlightTabId[]).map(
                (tabId) => {
                  const active = activeCollection === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectCollection(tabId)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#F7B519] text-[#0B1F42] shadow-sm'
                          : 'bg-white/10 hover:bg-white/18 text-slate-200 border border-white/15'
                      }`}
                    >
                      {SPOTLIGHT_COLLECTIONS[tabId].label}
                    </button>
                  );
                }
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectCategory(currentCollection.ctaCategory)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs font-extrabold tracking-wide transition-colors whitespace-nowrap shadow-md"
              >
                <span>ABRIR DEPARTAMENTO</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#0B1F42]" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Itens anteriores"
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="px-2 text-xs font-bold text-[#FFE28A] tabular-nums">
                  {safeStart + 1}/{maxStart + 1}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Próximos itens"
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Responsive Spotlight Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {visibleItems.map((item) => {
              const has360 = Boolean(item.angles && item.angles.length > 1);
              const logistics = resolveProductLogistics(
                item,
                productOverrides[item.id]
              );
              const buyUrl = buildConfiguredWhatsAppUrl(
                buildWhatsAppPurchaseMessage({
                  item,
                  logistics,
                  quantity: 1,
                })
              );

              return (
                <article
                  key={item.id}
                  className="bg-white text-[#0B1F42] rounded-2xl border border-white/15 shadow-[0_18px_38px_-14px_rgba(4,12,28,0.55)] flex flex-col overflow-hidden hover:-translate-y-0.5 transition-transform duration-200"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDetails(item)}
                    className="relative aspect-[4/3] w-full bg-[#F4F7FB] border-b border-slate-100 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1A4BB8]"
                    aria-label={`Ver detalhes e calcular frete de ${item.name}`}
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.imageAlt}
                      className={
                        item.imageFit === 'contain'
                          ? 'w-full h-full object-contain p-4'
                          : 'w-full h-full object-cover object-center'
                      }
                      fallbackTitle={item.name}
                    />
                    {has360 && (
                      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B1F42]/90 text-white text-[10px] font-bold">
                        <RotateCw className="w-2.5 h-2.5 text-[#F7B519]" aria-hidden="true" />
                        <span>360°</span>
                      </span>
                    )}
                  </button>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col">
                    <button
                      type="button"
                      onClick={() => onSelectCategory(item.categoryId)}
                      className="text-left text-[11px] font-bold text-[#1A4BB8] hover:underline"
                    >
                      {item.categoryLabel}
                    </button>

                    <h3 className="mt-1 text-base font-extrabold text-[#0B1F42] leading-snug">
                      {item.name}
                    </h3>

                    <p className="mt-1.5 text-sm font-extrabold text-[#0B1F42] tabular-nums">
                      {logistics.price !== null
                        ? formatBRL(logistics.price)
                        : 'Preço sob consulta'}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.applicationHint}
                    </p>

                    <div className="mt-auto pt-4 flex flex-col gap-2">
                      <div className="flex items-stretch gap-1.5">
                        <button
                          type="button"
                          onClick={() => addItem(item, 1, { openCheckoutNow: true })}
                          className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] text-white text-xs font-extrabold tracking-wide transition-colors whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-[#F7B519] shrink-0" aria-hidden="true" />
                          <span>COMPRAR NO SITE</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            addItem(item, 1, { openCartDrawer: true });
                            showToast({
                              title: 'Adicionado ao carrinho!',
                              description: item.name,
                              variant: 'success',
                            });
                          }}
                          aria-label={`Adicionar ${item.name} ao carrinho`}
                          title="Adicionar ao carrinho"
                          className="min-h-[42px] w-10 inline-flex items-center justify-center rounded-xl bg-[#FFF4CC] hover:bg-[#F7B519] border border-[#E5AD1B] text-[#0B1F42] transition-colors shrink-0"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <a
                        href={buyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold tracking-wide transition-colors whitespace-nowrap"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>COMPRAR PELO WHATSAPP</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenDetails(item)}
                        className="min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F4F7FB] hover:bg-[#FFF4CC] border border-slate-200 text-[#0B1F42] text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        <Truck className="w-3.5 h-3.5 text-[#1A4BB8]" aria-hidden="true" />
                        <span>
                          {has360 ? 'FRETE E DETALHES · 360°' : 'VER DETALHES E FRETE'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
