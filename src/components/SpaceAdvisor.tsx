import { useState, useMemo } from 'react';
import {
  SlidersHorizontal,
  Layers,
  Cog,
  Droplets,
  Cpu,
  Wind,
  Eye,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Camera,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  CatalogItem,
  CategoryId,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import {
  buildWhatsAppPurchaseMessage,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

type FinderNeedId =
  | 'placas-colmeias'
  | 'motores-helices'
  | 'bombas-hidraulica'
  | 'eletrica-controles'
  | 'novo-climatizador';

type AreaRangeId = 'ate-50' | '50-150' | 'acima-150';

interface SpaceAdvisorProps {
  onSelectCategory: (category: CategoryId) => void;
  onOpenDetails: (item: CatalogItem) => void;
  onOpenTechnicalVisit?: () => void;
}

const FINDER_OPTIONS: Array<{
  id: FinderNeedId;
  label: string;
  sub: string;
  categoryId: CategoryId;
  icon: typeof Layers;
}> = [
  {
    id: 'placas-colmeias',
    label: 'Placas e Colmeias',
    sub: 'Troca 10, 15, 20 cm ou sob medida',
    categoryId: 'placas-evaporativas',
    icon: Layers,
  },
  {
    id: 'motores-helices',
    label: 'Motores e Hélices',
    sub: 'Não gira, fraco ou motor S9',
    categoryId: 'motores',
    icon: Cog,
  },
  {
    id: 'bombas-hidraulica',
    label: 'Bombas e Boias',
    sub: 'Não molha a placa ou vaza água',
    categoryId: 'bombas',
    icon: Droplets,
  },
  {
    id: 'eletrica-controles',
    label: 'Elétrica e Controles',
    sub: 'Painel, placa, inversor ou sensor',
    categoryId: 'eletrica',
    icon: Cpu,
  },
  {
    id: 'novo-climatizador',
    label: 'Climatizador Novo',
    sub: 'Portátil ou industrial Rotoplast',
    categoryId: 'climatizadores-portateis',
    icon: Wind,
  },
];

const AREA_OPTIONS: Array<{
  id: AreaRangeId;
  label: string;
  hint: string;
}> = [
  { id: 'ate-50', label: 'Até 50 m²', hint: '4.000 a 7.000 m³/h' },
  { id: '50-150', label: '50 a 150 m²', hint: '12.000 a 24.000 m³/h' },
  { id: 'acima-150', label: 'Acima de 150 m²', hint: '26.000 a 91.000 m³/h' },
];

const PARTS_RECOMMENDATION_MAP: Record<
  Exclude<FinderNeedId, 'novo-climatizador'>,
  string[]
> = {
  'placas-colmeias': [
    'evaporclima-150-060-015',
    'evaporclima-180-060-015',
    'colmeias-rotoplast-sob-medida',
  ],
  'motores-helices': [
    'motor-s9-1-5cv',
    'motor-portatil-rotoplast',
    'helice-industrial-rotoplast',
  ],
  'bombas-hidraulica': [
    'bomba-rotoplast-2500',
    'bomba-evaporclima-3500',
    'componentes-hidraulicos-colmeias',
  ],
  'eletrica-controles': [
    'eletrica-controles',
    'eletrica-placas-portateis',
    'eletrica-inversor-quadro-touch',
  ],
};

const MACHINE_RECOMMENDATION_MAP: Record<AreaRangeId, string[]> = {
  'ate-50': ['roto-42-portatil', 'roto-46-portatil', 'roto-65-standard'],
  '50-150': ['roto-52-portatil', 'roto-70-touch', 'roto-80-touch'],
  'acima-150': ['roto-95-touch', 'roto-140-confort-touch', 'roto-55-portatil'],
};

export function SpaceAdvisor({
  onSelectCategory,
  onOpenDetails,
  onOpenTechnicalVisit,
}: SpaceAdvisorProps) {
  const { productOverrides, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const [isOpen, setIsOpen] = useState(true);
  const [selectedNeed, setSelectedNeed] =
    useState<FinderNeedId>('placas-colmeias');
  const [areaRange, setAreaRange] = useState<AreaRangeId>('50-150');

  const activeOption =
    FINDER_OPTIONS.find((opt) => opt.id === selectedNeed) ?? FINDER_OPTIONS[0];

  const recommendedItems = useMemo(() => {
    const ids =
      selectedNeed === 'novo-climatizador'
        ? MACHINE_RECOMMENDATION_MAP[areaRange]
        : PARTS_RECOMMENDATION_MAP[selectedNeed];
    return ids
      .map((id) => CATALOG_ITEMS.find((item) => item.id === id))
      .filter((item): item is CatalogItem => Boolean(item));
  }, [selectedNeed, areaRange]);

  const selectedAreaObj = AREA_OPTIONS.find((a) => a.id === areaRange);

  return (
    <div className="mb-10 sm:mb-12 rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_32px_-16px_rgba(11,31,66,0.12)] overflow-hidden">
      <div className="px-4 sm:px-6 py-4 bg-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#FFF7DB] border border-[#F7B519]/60 text-[#0B1F42] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-5 h-5 text-[#1A4BB8]" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold text-[#1A4BB8] tracking-wider uppercase">
              Buscador Rápido de Peças Clima Solar
            </p>
            <h3 className="text-base sm:text-lg font-extrabold text-[#0B1F42] leading-snug">
              Encontre a peça certa pelo defeito ou componente do seu climatizador
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#F4F7FB] hover:bg-slate-200/70 border border-slate-200 text-[#0B1F42] text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0"
        >
          <span>{isOpen ? 'Recolher buscador' : 'Abrir buscador rápido'}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-[#1A4BB8]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#1A4BB8]" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        <div className="p-4 sm:p-6 space-y-5">
          <div>
            <p className="text-xs font-extrabold text-[#0B1F42] mb-2.5">
              1. Selecione qual peça ou linha você precisa agora:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {FINDER_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = selectedNeed === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedNeed(opt.id)}
                    className={`min-h-[72px] p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between gap-1.5 ${
                      active
                        ? 'bg-[#0B1F42] border-[#0B1F42] text-white shadow-[0_8px_18px_rgba(11,31,66,0.2)]'
                        : 'bg-[#F4F7FB] hover:bg-white border-slate-200/90 text-[#0B1F42]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#F7B519]' : 'text-[#1A4BB8]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-extrabold leading-tight">
                        {opt.label}
                      </p>
                      <p
                        className={`text-[11px] leading-tight mt-0.5 ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {opt.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedNeed === 'novo-climatizador' && (
            <div>
              <p className="text-xs font-extrabold text-[#0B1F42] mb-2">
                2. Tamanho aproximado do ambiente:
              </p>
              <div className="grid grid-cols-3 gap-2 max-w-xl">
                {AREA_OPTIONS.map((opt) => {
                  const active = areaRange === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAreaRange(opt.id)}
                      className={`min-h-[60px] p-2.5 sm:p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-center ${
                        active
                          ? 'bg-[#FFF7DB] border-[#F7B519] text-[#0B1F42] shadow-xs ring-1 ring-[#F7B519]'
                          : 'bg-[#F4F7FB] hover:bg-white border-slate-200/90 text-slate-600'
                      }`}
                    >
                      <span className="text-xs font-extrabold text-[#0B1F42] leading-tight">
                        {opt.label}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 mt-1 leading-tight tabular-nums">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200/80">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <p className="text-xs sm:text-sm font-bold text-[#0B1F42]">
                {selectedNeed === 'novo-climatizador' ? (
                  <>
                    Climatizadores recomendados para{' '}
                    <span className="text-[#1A4BB8]">{selectedAreaObj?.label}</span>:
                  </>
                ) : (
                  <>
                    Principais itens em{' '}
                    <span className="text-[#1A4BB8]">{activeOption.label}</span>:
                  </>
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectCategory(activeOption.categoryId)}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1A4BB8] hover:underline"
                >
                  <span>Ver toda a linha</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <a
                  href={buildConfiguredWhatsAppUrl(
                    `Olá! Preciso identificar uma peça de reposição (${activeOption.label}) para o meu climatizador e quero enviar foto/medidas pelo WhatsApp.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#16A34A] hover:text-[#15803D]"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Enviar foto da peça no WhatsApp</span>
                </a>
                {onOpenTechnicalVisit && (
                  <button
                    type="button"
                    onClick={onOpenTechnicalVisit}
                    className="text-xs font-bold text-[#384B65] hover:text-[#0B1F42] hover:underline"
                  >
                    Solicitar visita técnica
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {recommendedItems.map((item) => {
                const has360 = Boolean(item.angles && item.angles.length > 1);
                const logistics = resolveProductLogistics(
                  item,
                  productOverrides[item.id]
                );
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200/90 bg-[#F4F7FB] p-3.5 flex items-center gap-3 hover:border-[#1A4BB8]/35 hover:bg-white transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDetails(item)}
                      className="relative w-20 h-20 rounded-xl bg-white border border-slate-200/80 shrink-0 overflow-hidden"
                      aria-label={`Ver detalhes de ${item.name}`}
                    >
                      <SafeImage
                        src={item.image}
                        alt={item.imageAlt}
                        className="w-full h-full object-contain p-1.5"
                        fallbackTitle={item.name}
                      />
                      {has360 && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0B1F42] text-white text-[9px] font-bold inline-flex items-center gap-0.5">
                          <RotateCw className="w-2.5 h-2.5 text-[#F7B519]" aria-hidden="true" />
                          <span>360°</span>
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#1A4BB8] truncate">
                        {item.categoryLabel}
                      </p>
                      <h4 className="text-sm font-extrabold text-[#0B1F42] truncate">
                        {item.name}
                      </h4>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {item.applicationHint}
                      </p>

                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenDetails(item)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#FFF7DB] border border-slate-200 text-[#0B1F42] text-[11px] font-bold transition-colors"
                        >
                          <Eye className="w-3 h-3 text-[#1A4BB8]" aria-hidden="true" />
                          <span>{has360 ? 'Frete / 360°' : 'Ver / Frete'}</span>
                        </button>
                        <a
                          href={buildConfiguredWhatsAppUrl(
                            buildWhatsAppPurchaseMessage({
                              item,
                              logistics,
                              quantity: 1,
                            })
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold transition-colors"
                        >
                          <WhatsAppIcon className="w-3 h-3" />
                          <span>Comprar</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
