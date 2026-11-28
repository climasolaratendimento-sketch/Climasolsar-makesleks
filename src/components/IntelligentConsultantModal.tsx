import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Compass,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Wind,
  Layers,
  Wrench,
  Calendar,
  Building2,
  Home,
  Store,
  ShoppingBag,
  Factory,
  Warehouse,
  Landmark,
  Dumbbell,
  Utensils,
  Sparkles,
  CheckCircle2,
  Camera,
  AlertCircle,
  Ruler,
  Maximize2,
  Users,
  Flame,
  Cpu,
  Plus,
  Minus,
  ExternalLink,
} from 'lucide-react';
import {
  AVAILABILITY_CONFIG,
  type CatalogItem,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import {
  calculateAirflowRecommendation,
  ENVIRONMENT_LABELS,
  formatM3h,
  formatNumberBR,
  HEAT_INTENSITY_LABELS,
  OPENING_LABELS,
  type AirflowCalculationInput,
  type AirflowRecommendationOption,
  type HeatIntensity,
  type MeasurementMode,
  type OpeningType,
  type RoomEnvironmentKind,
} from '../utils/airflowCalculator';
import {
  buildConsultantWhatsAppMessage,
  calculateEventRentalRecommendation,
  CONSULTANT_PATH_OPTIONS,
  getCatalogItemForAirflowOption,
  MAINTENANCE_SERVICE_LABELS,
  PART_CATEGORY_OPTIONS,
  recommendPartsFromCatalog,
  type ConsultantPathId,
  type MaintenanceServiceType,
  type PartCategoryChoiceId,
} from '../utils/consultantRecommender';
import { formatBRL, resolveProductLogistics } from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface IntelligentConsultantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct?: (productId: string) => void;
}

const PATH_ICONS: Record<ConsultantPathId, typeof Wind> = {
  buy_cooler: Wind,
  buy_parts: Layers,
  maintenance: Wrench,
  event_rental: Calendar,
  company_solutions: Building2,
};

const ENV_ICON_MAP: Record<RoomEnvironmentKind, typeof Home> = {
  residencia: Home,
  comercio: Store,
  loja: ShoppingBag,
  oficina: Wrench,
  industria: Factory,
  galpao: Warehouse,
  igreja: Landmark,
  academia: Dumbbell,
  restaurante: Utensils,
  salao: Sparkles,
  outro: Building2,
};

const COMPANY_SEGMENT_OPTIONS: Array<{
  id: string;
  label: string;
  env: RoomEnvironmentKind;
  defaultHeight: string;
}> = [
  { id: 'industria', label: 'Indústria / Produção', env: 'industria', defaultHeight: '5.5' },
  { id: 'galpao', label: 'Galpão / Logística', env: 'galpao', defaultHeight: '6.0' },
  { id: 'loja', label: 'Loja / Supermercado', env: 'loja', defaultHeight: '3.8' },
  { id: 'oficina', label: 'Oficina / Agro / Garagem', env: 'oficina', defaultHeight: '4.5' },
  { id: 'restaurante', label: 'Restaurante / Cozinha', env: 'restaurante', defaultHeight: '3.2' },
  { id: 'comercio', label: 'Salão / Academia / Escritório', env: 'comercio', defaultHeight: '3.2' },
];

const BRAND_CHOICES = [
  'Rotoplast',
  'Evapor Clima',
  'Outra marca',
  'Não sei informar',
];

const MODEL_QUICK_SUGGESTIONS = [
  'Roto 42 / 46 / 52 Portátil',
  'Roto 55 Portátil',
  'Roto 70 / 80 / 95 Touch',
  'Roto 140 / 160 / 170',
  'Roto 90 / 110 / 150 Teto',
  'Placa 1,50 x 0,60 x 0,15',
];

const DEFECT_QUICK_CHIPS = [
  'Não está molhando a placa',
  'Ventilador não gira / fraco',
  'Vazamento de água',
  'Painel / controle não responde',
  'Barulho ou vibração',
  'Revisão e limpeza completa',
];

const EVENT_TYPES = [
  'Casamento / Festa',
  'Feira / Exposição',
  'Evento Corporativo',
  'Igreja / Culto / Esportivo',
  'Outro evento',
];

function parsePositiveDecimal(raw: string): number {
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function IntelligentConsultantModal({
  isOpen,
  onClose,
  onSelectProduct,
}: IntelligentConsultantModalProps) {
  const {
    airflowModels,
    airflowParameters,
    productOverrides,
    buildConfiguredWhatsAppUrl,
  } = useStoreConfig();

  // Wizard step & path state
  const [step, setStep] = useState<number>(1);
  const [selectedPath, setSelectedPath] = useState<ConsultantPathId | null>(null);

  // Cooler / Company Sizing state
  const [environment, setEnvironment] =
    useState<RoomEnvironmentKind>('comercio');
  const [companySegment, setCompanySegment] = useState<string>(
    'Loja / Supermercado'
  );
  const [measurementMode, setMeasurementMode] =
    useState<MeasurementMode>('area');
  const [areaStr, setAreaStr] = useState('80');
  const [ceilingStr, setCeilingStr] = useState('3.5');
  const [lengthStr, setLengthStr] = useState('12');
  const [widthStr, setWidthStr] = useState('8');
  const [heightStr, setHeightStr] = useState('4');
  const [opening, setOpening] = useState<OpeningType>('semiaberto');
  const [heatIntensity, setHeatIntensity] = useState<HeatIntensity>('media');
  const [peopleCount, setPeopleCount] = useState<number>(15);
  const [hasHeatEquipment, setHasHeatEquipment] = useState(false);
  const [heatEquipmentNotes, setHeatEquipmentNotes] = useState('');
  const [selectedTier, setSelectedTier] = useState<
    'recommended' | 'economical' | 'highPower'
  >('recommended');

  // Parts flow state
  const [partBrand, setPartBrand] = useState('Rotoplast');
  const [partModel, setPartModel] = useState('');
  const [partCategory, setPartCategory] =
    useState<PartCategoryChoiceId>('placas-evaporativas');
  const [hasPartPhoto, setHasPartPhoto] = useState(true);
  const [partQuantities, setPartQuantities] = useState<Record<string, number>>(
    {}
  );

  // Maintenance flow state
  const [maintBrand, setMaintBrand] = useState('Rotoplast');
  const [maintModel, setMaintModel] = useState('');
  const [maintServiceType, setMaintServiceType] =
    useState<MaintenanceServiceType>('manutencao');
  const [maintDefect, setMaintDefect] = useState('');
  const [maintCity, setMaintCity] = useState('');

  // Event rental flow state
  const [eventType, setEventType] = useState('Casamento / Festa');
  const [eventOpening, setEventOpening] = useState<OpeningType>('semiaberto');
  const [eventAreaStr, setEventAreaStr] = useState('100');
  const [eventGuestsStr, setEventGuestsStr] = useState('80');
  const [eventDate, setEventDate] = useState('');
  const [eventCity, setEventCity] = useState('');
  const [selectedEventTier, setSelectedEventTier] = useState<
    'recommended' | 'economical' | 'highPower'
  >('recommended');

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const resetConsultant = () => {
    setStep(1);
    setSelectedPath(null);
    setSelectedTier('recommended');
    setSelectedEventTier('recommended');
  };

  const handleChoosePath = (path: ConsultantPathId) => {
    setSelectedPath(path);
    setSelectedTier('recommended');
    setSelectedEventTier('recommended');
    if (path === 'company_solutions') {
      setEnvironment('loja');
      setCompanySegment('Loja / Supermercado');
      setAreaStr('150');
      setCeilingStr('4.0');
    } else if (path === 'buy_cooler') {
      setEnvironment('comercio');
      setAreaStr('80');
      setCeilingStr('3.5');
    }
    setStep(2);
  };

  // Cooler & Company calculation (delegates 100% to existing airflowCalculator.ts)
  const coolerCalcInput: AirflowCalculationInput = useMemo(
    () => ({
      measurementMode,
      areaM2Input: parsePositiveDecimal(areaStr),
      ceilingHeightMInput: Math.max(2.2, parsePositiveDecimal(ceilingStr) || 3.2),
      lengthMInput: parsePositiveDecimal(lengthStr),
      widthMInput: parsePositiveDecimal(widthStr),
      heightMInput: Math.max(2.2, parsePositiveDecimal(heightStr) || 3.5),
      environment,
      opening,
      heatIntensity,
      peopleCount: Math.max(0, Math.round(peopleCount || 0)),
      hasHeatEquipment,
    }),
    [
      measurementMode,
      areaStr,
      ceilingStr,
      lengthStr,
      widthStr,
      heightStr,
      environment,
      opening,
      heatIntensity,
      peopleCount,
      hasHeatEquipment,
    ]
  );

  const coolerResult = useMemo(
    () =>
      calculateAirflowRecommendation(
        coolerCalcInput,
        airflowModels,
        airflowParameters,
        productOverrides
      ),
    [coolerCalcInput, airflowModels, airflowParameters, productOverrides]
  );

  const coolerOptionsList = useMemo(() => {
    const list: Array<{
      tier: 'recommended' | 'economical' | 'highPower';
      badge: string;
      option: AirflowRecommendationOption;
    }> = [];
    if (coolerResult.recommended) {
      list.push({
        tier: 'recommended',
        badge: 'Melhor opção para o ambiente',
        option: coolerResult.recommended,
      });
    }
    if (coolerResult.economicalAlternative) {
      list.push({
        tier: 'economical',
        badge: 'Melhor custo-benefício',
        option: coolerResult.economicalAlternative,
      });
    }
    if (coolerResult.highPowerAlternative) {
      list.push({
        tier: 'highPower',
        badge: 'Opção de maior capacidade',
        option: coolerResult.highPowerAlternative,
      });
    }
    return list;
  }, [coolerResult]);

  const activeCoolerChoice = useMemo(() => {
    const found = coolerOptionsList.find((o) => o.tier === selectedTier);
    return found?.option ?? coolerResult.recommended;
  }, [coolerOptionsList, selectedTier, coolerResult.recommended]);

  // Parts recommendation
  const partsRecommendation = useMemo(
    () =>
      recommendPartsFromCatalog({
        brand: partBrand,
        model: partModel,
        partCategory,
        hasPhoto: hasPartPhoto,
      }),
    [partBrand, partModel, partCategory, hasPartPhoto]
  );

  // Event rental recommendation (uses airflowCalculator.ts underneath)
  const eventRentalInput = useMemo(
    () => ({
      eventType,
      opening: eventOpening,
      areaM2: parsePositiveDecimal(eventAreaStr),
      guestsCount: Math.max(0, Math.round(Number(eventGuestsStr) || 0)),
      eventDate,
      city: eventCity,
    }),
    [eventType, eventOpening, eventAreaStr, eventGuestsStr, eventDate, eventCity]
  );

  const eventCalculation = useMemo(
    () =>
      calculateEventRentalRecommendation(
        eventRentalInput,
        airflowModels,
        airflowParameters,
        productOverrides
      ),
    [eventRentalInput, airflowModels, airflowParameters, productOverrides]
  );

  const eventOptionsList = useMemo(() => {
    const list: Array<{
      tier: 'recommended' | 'economical' | 'highPower';
      badge: string;
      option: AirflowRecommendationOption;
    }> = [];
    if (eventCalculation.result.recommended) {
      list.push({
        tier: 'recommended',
        badge: 'Melhor opção para o evento',
        option: eventCalculation.result.recommended,
      });
    }
    if (eventCalculation.result.economicalAlternative) {
      list.push({
        tier: 'economical',
        badge: 'Melhor custo-benefício',
        option: eventCalculation.result.economicalAlternative,
      });
    }
    if (eventCalculation.result.highPowerAlternative) {
      list.push({
        tier: 'highPower',
        badge: 'Maior vazão por unidade',
        option: eventCalculation.result.highPowerAlternative,
      });
    }
    return list;
  }, [eventCalculation]);

  const activeEventChoice = useMemo(() => {
    const found = eventOptionsList.find((o) => o.tier === selectedEventTier);
    return found?.option ?? eventCalculation.result.recommended;
  }, [eventOptionsList, selectedEventTier, eventCalculation.result.recommended]);

  // Step bounds
  const totalSteps =
    selectedPath === 'buy_cooler' || selectedPath === 'company_solutions'
      ? 4
      : selectedPath
        ? 3
        : 3;

  const progressPercent = Math.min(100, Math.round((step / totalSteps) * 100));

  const coolerMeasureInvalid =
    (selectedPath === 'buy_cooler' || selectedPath === 'company_solutions') &&
    step === 2 &&
    (measurementMode === 'area'
      ? parsePositiveDecimal(areaStr) <= 0
      : parsePositiveDecimal(lengthStr) <= 0 ||
        parsePositiveDecimal(widthStr) <= 0);

  const maintenanceInvalid =
    selectedPath === 'maintenance' &&
    step === 2 &&
    (!maintDefect.trim() || !maintCity.trim());

  const eventInvalid =
    selectedPath === 'event_rental' &&
    step === 2 &&
    parsePositiveDecimal(eventAreaStr) <= 0 &&
    (Number(eventGuestsStr) || 0) <= 0;

  // Build final WhatsApp quote URL
  const finalWhatsAppUrl = useMemo(() => {
    if (!selectedPath) return buildConfiguredWhatsAppUrl('');
    const message = buildConsultantWhatsAppMessage({
      path: selectedPath,
      cooler:
        selectedPath === 'buy_cooler' || selectedPath === 'company_solutions'
          ? {
              input: coolerCalcInput,
              result: coolerResult,
              selectedOption: activeCoolerChoice,
              businessSegment:
                selectedPath === 'company_solutions' ? companySegment : undefined,
              heatEquipmentNotes,
            }
          : undefined,
      parts:
        selectedPath === 'buy_parts'
          ? {
              input: {
                brand: partBrand,
                model: partModel,
                partCategory,
                hasPhoto: hasPartPhoto,
              },
              recommendedItems: partsRecommendation.items,
              selectedQuantities: partQuantities,
              productOverrides,
            }
          : undefined,
      maintenance:
        selectedPath === 'maintenance'
          ? {
              brand: maintBrand,
              model: maintModel,
              defect: maintDefect,
              city: maintCity,
              serviceType: maintServiceType,
            }
          : undefined,
      event:
        selectedPath === 'event_rental'
          ? {
              input: eventRentalInput,
              result: eventCalculation.result,
              selectedOption: activeEventChoice,
            }
          : undefined,
    });
    return buildConfiguredWhatsAppUrl(message);
  }, [
    selectedPath,
    buildConfiguredWhatsAppUrl,
    coolerCalcInput,
    coolerResult,
    activeCoolerChoice,
    companySegment,
    heatEquipmentNotes,
    partBrand,
    partModel,
    partCategory,
    hasPartPhoto,
    partsRecommendation.items,
    partQuantities,
    productOverrides,
    maintBrand,
    maintModel,
    maintDefect,
    maintCity,
    maintServiceType,
    eventRentalInput,
    eventCalculation.result,
    activeEventChoice,
  ]);

  if (!isOpen) return null;

  const isResultStep =
    (selectedPath === 'buy_cooler' || selectedPath === 'company_solutions')
      ? step === 4
      : step === 3 && selectedPath !== null;

  const handleInspectCatalogItem = (itemId: string) => {
    if (!onSelectProduct) return;
    onClose();
    onSelectProduct(itemId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 lg:p-6 bg-[#061126]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultant-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[92vh] max-w-4xl bg-white sm:rounded-3xl shadow-[0_30px_80px_-15px_rgba(4,12,28,0.7)] border border-[#1A4BB8]/25 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Deep-Navy Header + Progress */}
        <header className="bg-gradient-to-r from-[#07142B] via-[#0B1F42] to-[#13387D] text-white px-5 sm:px-7 py-4 sm:py-5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-md">
                <Compass className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id="consultant-modal-title"
                  className="text-base sm:text-lg font-extrabold tracking-tight truncate"
                >
                  Consultor Inteligente ClimaSolar
                </h2>
                <p className="text-xs text-slate-300 truncate">
                  {selectedPath
                    ? `Etapa ${step} de ${totalSteps} · Orientação personalizada`
                    : 'Etapa 1 · Identificação da necessidade'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {step > 1 && (
                <button
                  type="button"
                  onClick={resetConsultant}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-bold text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Recomeçar</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar Consultor Inteligente"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#FB923C] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>

        {/* Scrollable Guided Workspace */}
        <div className="flex-1 overflow-y-auto bg-[#F4F7FB] px-5 sm:px-7 py-6 space-y-6">
          {/* STEP 1: IDENTIFICAÇÃO DA NECESSIDADE */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#EEF4FC] border border-[#1A4BB8]/20 p-4 sm:p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                  Assistente Virtual ClimaSolar
                </p>
                <h3 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0B1F42]">
                  O que você está procurando?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Selecione uma opção abaixo para iniciarmos seu atendimento
                  guiado e recomendarmos a melhor solução do nosso catálogo.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {CONSULTANT_PATH_OPTIONS.map((opt) => {
                  const Icon = PATH_ICONS[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleChoosePath(opt.id)}
                      className="group w-full text-left rounded-2xl bg-white hover:bg-[#EEF4FC]/70 border border-slate-200 hover:border-[#1A4BB8] p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all duration-150 flex items-center justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
                    >
                      <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <span className="w-11 h-11 rounded-xl bg-[#0B1F42] group-hover:bg-[#EA580C] text-white flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-extrabold text-[#0B1F42] leading-snug">
                            {opt.title}
                          </p>
                          <p className="mt-0.5 text-xs sm:text-sm text-slate-600 leading-snug">
                            {opt.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="w-5 h-5 text-slate-400 group-hover:text-[#EA580C] group-hover:translate-x-0.5 transition-all shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* PATH 1 & 5 - STEP 2: AMBIENTE E MEDIDAS */}
          {(selectedPath === 'buy_cooler' ||
            selectedPath === 'company_solutions') &&
            step === 2 && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-[#EEF4FC] border border-[#1A4BB8]/20 p-4 sm:p-5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                    {selectedPath === 'company_solutions'
                      ? 'Soluções Corporativas e Industriais'
                      : 'Consultoria de Dimensionamento'}
                  </p>
                  <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                    {selectedPath === 'company_solutions'
                      ? 'Qual é o segmento e tamanho da sua empresa?'
                      : 'Qual ambiente deseja climatizar e qual o tamanho aproximado?'}
                  </h3>
                </div>

                {selectedPath === 'company_solutions' ? (
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42] mb-2.5">
                      1. Segmento ou tipo de ambiente empresarial
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {COMPANY_SEGMENT_OPTIONS.map((seg) => {
                        const active = companySegment === seg.label;
                        const Icon = ENV_ICON_MAP[seg.env];
                        return (
                          <button
                            key={seg.id}
                            type="button"
                            onClick={() => {
                              setCompanySegment(seg.label);
                              setEnvironment(seg.env);
                              setCeilingStr(seg.defaultHeight);
                              setHeightStr(seg.defaultHeight);
                            }}
                            className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                              active
                                ? 'bg-[#0B1F42] border-[#0B1F42] text-white shadow-sm'
                                : 'bg-white hover:border-[#1A4BB8]/60 border-slate-200 text-[#0B1F42]'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-[#FB923C]' : 'text-[#1A4BB8]'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="text-xs sm:text-sm font-bold leading-snug">
                              {seg.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42] mb-2.5">
                      1. Qual ambiente deseja climatizar?
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {(Object.keys(ENVIRONMENT_LABELS) as RoomEnvironmentKind[]).map(
                        (envKey) => {
                          const meta = ENVIRONMENT_LABELS[envKey];
                          const Icon = ENV_ICON_MAP[envKey];
                          const active = environment === envKey;
                          return (
                            <button
                              key={envKey}
                              type="button"
                              onClick={() => {
                                setEnvironment(envKey);
                                if (envKey === 'galpao' || envKey === 'industria') {
                                  setCeilingStr('5.0');
                                  setHeightStr('5.0');
                                } else {
                                  setCeilingStr('3.2');
                                  setHeightStr('3.5');
                                }
                              }}
                              className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                                active
                                  ? 'bg-[#0B1F42] border-[#0B1F42] text-white shadow-sm'
                                  : 'bg-white hover:border-[#1A4BB8]/60 border-slate-200 text-[#0B1F42]'
                              }`}
                            >
                              <Icon
                                className={`w-4 h-4 ${
                                  active ? 'text-[#FB923C]' : 'text-[#1A4BB8]'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="text-xs font-extrabold leading-tight">
                                {meta.label}
                              </span>
                              <span
                                className={`text-[11px] leading-tight ${
                                  active ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {meta.hint}
                              </span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

                {/* Size mode toggle: m² vs Length × Width × Height */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                      2. Tamanho aproximado do ambiente
                    </p>
                    <div className="inline-flex rounded-xl bg-[#F4F7FB] p-1 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setMeasurementMode('area')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          measurementMode === 'area'
                            ? 'bg-[#1A4BB8] text-white shadow-2xs'
                            : 'text-slate-600 hover:text-[#0B1F42]'
                        }`}
                      >
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Informar em m²</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMeasurementMode('dimensions')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          measurementMode === 'dimensions'
                            ? 'bg-[#1A4BB8] text-white shadow-2xs'
                            : 'text-slate-600 hover:text-[#0B1F42]'
                        }`}
                      >
                        <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Comprimento × Largura × Altura</span>
                      </button>
                    </div>
                  </div>

                  {measurementMode === 'area' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="consultor-area-m2"
                          className="block text-xs font-bold text-slate-700 mb-1.5"
                        >
                          Área aproximada (m²) *
                        </label>
                        <input
                          id="consultor-area-m2"
                          type="number"
                          min="1"
                          step="any"
                          value={areaStr}
                          onChange={(e) => setAreaStr(e.target.value)}
                          placeholder="Ex.: 80"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultor-ceiling-m"
                          className="block text-xs font-bold text-slate-700 mb-1.5"
                        >
                          Altura / pé-direito aproximado (m)
                        </label>
                        <input
                          id="consultor-ceiling-m"
                          type="number"
                          min="2"
                          step="0.1"
                          value={ceilingStr}
                          onChange={(e) => setCeilingStr(e.target.value)}
                          placeholder="Ex.: 3.5"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label
                          htmlFor="consultor-length-m"
                          className="block text-xs font-bold text-slate-700 mb-1.5"
                        >
                          Comprimento (m) *
                        </label>
                        <input
                          id="consultor-length-m"
                          type="number"
                          min="1"
                          step="0.1"
                          value={lengthStr}
                          onChange={(e) => setLengthStr(e.target.value)}
                          placeholder="Ex.: 12"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultor-width-m"
                          className="block text-xs font-bold text-slate-700 mb-1.5"
                        >
                          Largura (m) *
                        </label>
                        <input
                          id="consultor-width-m"
                          type="number"
                          min="1"
                          step="0.1"
                          value={widthStr}
                          onChange={(e) => setWidthStr(e.target.value)}
                          placeholder="Ex.: 8"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultor-height-m"
                          className="block text-xs font-bold text-slate-700 mb-1.5"
                        >
                          Altura (m)
                        </label>
                        <input
                          id="consultor-height-m"
                          type="number"
                          min="2"
                          step="0.1"
                          value={heightStr}
                          onChange={(e) => setHeightStr(e.target.value)}
                          placeholder="Ex.: 4"
                          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                        />
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-[#EEF4FC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#0B1F42] tabular-nums">
                    <span>
                      Área calculada:{' '}
                      <strong>{formatNumberBR(coolerResult.areaM2, 1)} m²</strong>
                    </span>
                    <span>
                      Volume aproximado:{' '}
                      <strong>{formatNumberBR(coolerResult.volumeM3, 1)} m³</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}

          {/* PATH 1 & 5 - STEP 3: ABERTURA, CALOR, PESSOAS E MÁQUINAS */}
          {(selectedPath === 'buy_cooler' ||
            selectedPath === 'company_solutions') &&
            step === 3 && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-[#EEF4FC] border border-[#1A4BB8]/20 p-4 sm:p-5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                    Condições Térmicas do Ambiente
                  </p>
                  <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                    Conte sobre ventilação, calor e circulação no local
                  </h3>
                </div>

                {/* Opening */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                    1. O local é aberto, parcialmente aberto ou fechado?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['fechado', 'semiaberto', 'aberto'] as OpeningType[]).map(
                      (opKey) => {
                        const meta = OPENING_LABELS[opKey];
                        const active = opening === opKey;
                        return (
                          <button
                            key={opKey}
                            type="button"
                            onClick={() => setOpening(opKey)}
                            className={`p-3.5 rounded-xl border text-left transition-all ${
                              active
                                ? 'bg-[#0B1F42] border-[#0B1F42] text-white shadow-sm'
                                : 'bg-[#F4F7FB] hover:bg-white border-slate-200 text-[#0B1F42]'
                            }`}
                          >
                            <p className="text-xs font-extrabold">
                              {opKey === 'semiaberto'
                                ? 'Parcialmente aberto'
                                : meta.label}
                            </p>
                            <p
                              className={`mt-1 text-[11px] leading-snug ${
                                active ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {meta.description}
                            </p>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Heat intensity */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                      2. O ambiente possui muito calor?
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['baixa', 'media', 'alta'] as HeatIntensity[]).map(
                      (hKey) => {
                        const active = heatIntensity === hKey;
                        const labelText =
                          hKey === 'baixa'
                            ? 'Não · Calor ameno'
                            : hKey === 'media'
                              ? 'Calor moderado'
                              : 'Sim · Muito calor';
                        return (
                          <button
                            key={hKey}
                            type="button"
                            onClick={() => setHeatIntensity(hKey)}
                            className={`p-3.5 rounded-xl border text-left transition-all ${
                              active
                                ? 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm'
                                : 'bg-[#F4F7FB] hover:bg-white border-slate-200 text-[#0B1F42]'
                            }`}
                          >
                            <p className="text-xs font-extrabold">{labelText}</p>
                            <p
                              className={`mt-1 text-[11px] leading-snug ${
                                active ? 'text-orange-50' : 'text-slate-500'
                              }`}
                            >
                              {HEAT_INTENSITY_LABELS[hKey].description}
                            </p>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* People + Heat Equipment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#1A4BB8]" aria-hidden="true" />
                      <label
                        htmlFor="consultor-people"
                        className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]"
                      >
                        3. Quantas pessoas costumam permanecer no local?
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[4, 12, 25, 50, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPeopleCount(preset)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                            peopleCount === preset
                              ? 'bg-[#1A4BB8] text-white'
                              : 'bg-[#F4F7FB] hover:bg-[#EEF4FC] text-[#0B1F42] border border-slate-200'
                          }`}
                        >
                          ~{preset} pessoas
                        </button>
                      ))}
                    </div>
                    <input
                      id="consultor-people"
                      type="number"
                      min="0"
                      value={peopleCount}
                      onChange={(e) =>
                        setPeopleCount(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-[#1A4BB8]" aria-hidden="true" />
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                        4. Existe alguma máquina ou equipamento que gera calor?
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setHasHeatEquipment(false)}
                        className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition-all ${
                          !hasHeatEquipment
                            ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                            : 'bg-[#F4F7FB] border-slate-200 text-[#0B1F42]'
                        }`}
                      >
                        Não possui
                      </button>
                      <button
                        type="button"
                        onClick={() => setHasHeatEquipment(true)}
                        className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition-all ${
                          hasHeatEquipment
                            ? 'bg-[#EA580C] border-[#EA580C] text-white'
                            : 'bg-[#F4F7FB] border-slate-200 text-[#0B1F42]'
                        }`}
                      >
                        Sim, gera calor
                      </button>
                    </div>
                    {hasHeatEquipment && (
                      <input
                        type="text"
                        value={heatEquipmentNotes}
                        onChange={(e) => setHeatEquipmentNotes(e.target.value)}
                        placeholder="Ex.: fornos, compressores, solda, motores..."
                        className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

          {/* PATH 1 & 5 - STEP 4: RECOMENDAÇÃO DE PRODUTOS + RESUMO */}
          {(selectedPath === 'buy_cooler' ||
            selectedPath === 'company_solutions') &&
            step === 4 && (
              <div className="space-y-6">
                {/* Summary Header Card */}
                <div className="rounded-2xl bg-gradient-to-br from-[#07142B] to-[#13387D] text-white p-5 sm:p-6 shadow-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FB923C]">
                        Resultado do Dimensionamento ClimaSolar
                      </p>
                      <h3 className="mt-1 text-xl sm:text-2xl font-extrabold">
                        Vazão estimada: {formatM3h(coolerResult.requiredAirflowM3h)}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                        {coolerResult.explanation}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-left sm:text-right tabular-nums">
                      <p className="text-[11px] text-slate-300 font-semibold">
                        Área / Volume calculados
                      </p>
                      <p className="text-base font-extrabold text-white">
                        {formatNumberBR(coolerResult.areaM2, 1)} m² ·{' '}
                        {formatNumberBR(coolerResult.volumeM3, 0)} m³
                      </p>
                      <p className="text-[11px] text-[#FB923C] font-bold">
                        {formatNumberBR(coolerResult.effectiveRenewalRate, 1)} renovações/hora
                      </p>
                    </div>
                  </div>
                </div>

                {/* Up to 3 Catalog Alternatives */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-extrabold text-[#0B1F42]">
                      Equipamentos recomendados do catálogo ClimaSolar (selecione o ideal para seu orçamento):
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                    {coolerOptionsList.map(({ tier, badge, option }) => {
                      const isChosen =
                        activeCoolerChoice?.entry.id === option.entry.id &&
                        activeCoolerChoice?.quantity === option.quantity;
                      const catalogItem = getCatalogItemForAirflowOption(option);
                      const logistics = catalogItem
                        ? resolveProductLogistics(
                            catalogItem,
                            productOverrides[catalogItem.id]
                          )
                        : null;
                      const unitPrice = option.unitPrice ?? logistics?.price ?? null;

                      return (
                        <article
                          key={`${tier}-${option.entry.id}`}
                          onClick={() => setSelectedTier(tier)}
                          className={`cursor-pointer rounded-2xl bg-white border-2 transition-all flex flex-col overflow-hidden ${
                            isChosen
                              ? 'border-[#EA580C] shadow-[0_14px_30px_-10px_rgba(234,88,12,0.28)]'
                              : 'border-slate-200 hover:border-[#1A4BB8]/60 shadow-2xs'
                          }`}
                        >
                          <div
                            className={`px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-between ${
                              isChosen
                                ? 'bg-[#EA580C] text-white'
                                : 'bg-[#EEF4FC] text-[#0B1F42]'
                            }`}
                          >
                            <span>{badge}</span>
                            {isChosen && (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                          </div>

                          <div className="aspect-[4/3] bg-[#F4F7FB] border-b border-slate-100 flex items-center justify-center p-3">
                            <SafeImage
                              src={catalogItem?.image ?? option.entry.image}
                              alt={catalogItem?.imageAlt ?? option.entry.model}
                              className="w-full h-full object-contain"
                              fallbackTitle={option.entry.model}
                            />
                          </div>

                          <div className="p-4 flex-1 flex flex-col space-y-2.5">
                            <div>
                              <p className="text-[11px] font-bold text-[#1A4BB8]">
                                {option.entry.brand} · Vazão {formatM3h(option.entry.airflowM3h)}
                              </p>
                              <h5 className="text-sm sm:text-base font-extrabold text-[#0B1F42] leading-snug mt-0.5">
                                {catalogItem?.name ?? option.entry.model}
                              </h5>
                            </div>

                            <div className="rounded-xl bg-[#F4F7FB] px-3 py-2 text-xs space-y-1 tabular-nums">
                              <p className="font-bold text-[#0B1F42]">
                                Quantidade sugerida:{' '}
                                <span className="text-[#EA580C]">
                                  {option.quantity}{' '}
                                  {option.quantity === 1 ? 'unidade' : 'unidades'}
                                </span>
                              </p>
                              <p className="text-slate-600">
                                Vazão total: {formatM3h(option.totalAirflowM3h)} (
                                {option.coveragePercent}%)
                              </p>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              {catalogItem?.applicationHint ?? option.entry.description}
                            </p>

                            <ul className="space-y-1 text-[11px] text-slate-600">
                              {(
                                catalogItem?.highlights ?? option.entry.characteristics
                              )
                                .slice(0, 3)
                                .map((hl) => (
                                  <li key={hl} className="flex items-start gap-1.5">
                                    <CheckCircle2
                                      className="w-3 h-3 text-[#16A34A] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{hl}</span>
                                  </li>
                                ))}
                            </ul>

                            <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-extrabold text-[#0B1F42] tabular-nums">
                                  {unitPrice !== null
                                    ? `${formatBRL(unitPrice)} /un.`
                                    : 'Preço sob consulta'}
                                </p>
                                {catalogItem && (
                                  <p className="text-[10px] font-semibold text-slate-500">
                                    {AVAILABILITY_CONFIG[catalogItem.availability].label}
                                  </p>
                                )}
                              </div>
                              {catalogItem && onSelectProduct && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleInspectCatalogItem(catalogItem.id);
                                  }}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1A4BB8] hover:underline"
                                >
                                  <span>Ficha técnica</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>

                {/* Quote Summary Box */}
                <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                    Resumo Automático do Orçamento
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    <p>
                      <strong>Necessidade:</strong>{' '}
                      {selectedPath === 'company_solutions'
                        ? `Soluções empresariais (${companySegment})`
                        : `Compra de climatizador (${ENVIRONMENT_LABELS[environment].label})`}
                    </p>
                    <p className="tabular-nums">
                      <strong>Dimensões / Área:</strong>{' '}
                      {formatNumberBR(coolerResult.areaM2, 1)} m² (pé-direito{' '}
                      {formatNumberBR(coolerResult.heightM, 1)} m)
                    </p>
                    <p className="tabular-nums">
                      <strong>Vazão estimada:</strong>{' '}
                      {formatM3h(coolerResult.requiredAirflowM3h)}
                    </p>
                    {activeCoolerChoice && (
                      <p className="tabular-nums">
                        <strong>Selecionado:</strong> {activeCoolerChoice.quantity}x{' '}
                        {activeCoolerChoice.entry.model}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 pt-1">
                    Observação: nossa equipe confirma a tensão elétrica (127V,
                    220V ou 380V trifásico) e disponibilidade imediata direto no
                    WhatsApp.
                  </p>
                </div>
              </div>
            )}

          {/* PATH 2: BUY PARTS - STEP 2 */}
          {selectedPath === 'buy_parts' && step === 2 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#EEF4FC] border border-[#1A4BB8]/20 p-4 sm:p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                  Consultoria de Peças e Acessórios
                </p>
                <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                  Informe a marca, o modelo e a peça que precisa repor
                </h3>
              </div>

              {/* Brand */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                  1. Qual marca do climatizador?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {BRAND_CHOICES.map((brand) => {
                    const active = partBrand === brand;
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => setPartBrand(brand)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-extrabold transition-all ${
                          active
                            ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                            : 'bg-[#F4F7FB] hover:bg-white border-slate-200 text-[#0B1F42]'
                        }`}
                      >
                        {brand}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Model */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                <label
                  htmlFor="consultor-part-model"
                  className="block text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]"
                >
                  2. Qual modelo ou medida da peça? (opcional)
                </label>
                <input
                  id="consultor-part-model"
                  type="text"
                  value={partModel}
                  onChange={(e) => setPartModel(e.target.value)}
                  placeholder="Ex.: Roto 52, Roto 80 Touch, Motor S9 1,5 CV ou Placa 1,50 x 0,60"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                />
                <div className="flex flex-wrap gap-1.5">
                  {MODEL_QUICK_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setPartModel(suggestion)}
                      className="px-2.5 py-1 rounded-lg bg-[#F4F7FB] hover:bg-[#EEF4FC] border border-slate-200 text-[11px] font-semibold text-[#0B1F42]"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* Part category */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                  3. Qual peça precisa?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {PART_CATEGORY_OPTIONS.map((cat) => {
                    const active = partCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPartCategory(cat.id)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-[#0B1F42] border-[#0B1F42] text-white shadow-sm'
                            : 'bg-[#F4F7FB] hover:bg-white border-slate-200 text-[#0B1F42]'
                        }`}
                      >
                        <p className="text-xs font-extrabold">{cat.label}</p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {cat.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Has photo */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42]">
                    4. Possui foto da peça ou do equipamento?
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setHasPartPhoto(true)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-extrabold transition-all ${
                      hasPartPhoto
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-[#F4F7FB] border-slate-200 text-[#0B1F42]'
                    }`}
                  >
                    Sim, tenho foto para enviar no WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasPartPhoto(false)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-extrabold transition-all ${
                      !hasPartPhoto
                        ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                        : 'bg-[#F4F7FB] border-slate-200 text-[#0B1F42]'
                    }`}
                  >
                    Não tenho foto no momento
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PATH 2: BUY PARTS - STEP 3: RECOMMENDATIONS & SUMMARY */}
          {selectedPath === 'buy_parts' && step === 3 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] p-4 sm:p-5 flex items-start gap-3.5">
                <AlertCircle
                  className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm font-extrabold text-[#7C2D12]">
                    Confirmação de compatibilidade ClimaSolar
                  </p>
                  <p className="text-xs text-[#9A3412] leading-relaxed">
                    {partsRecommendation.uncertaintyAdvisory}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-sm sm:text-base font-extrabold text-[#0B1F42] mb-3">
                  Peças compatíveis no catálogo ClimaSolar (ajuste as quantidades desejadas):
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                  {partsRecommendation.items.map((item) => {
                    const logistics = resolveProductLogistics(
                      item,
                      productOverrides[item.id]
                    );
                    const qty = partQuantities[item.id] ?? 1;

                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col overflow-hidden"
                      >
                        <div className="aspect-[4/3] bg-[#F4F7FB] border-b border-slate-100 flex items-center justify-center p-3">
                          <SafeImage
                            src={item.image}
                            alt={item.imageAlt}
                            className="w-full h-full object-contain"
                            fallbackTitle={item.name}
                          />
                        </div>

                        <div className="p-4 flex-1 flex flex-col space-y-2.5">
                          <div>
                            <p className="text-[11px] font-bold text-[#1A4BB8]">
                              {item.brand || item.categoryLabel}
                            </p>
                            <h5 className="text-sm font-extrabold text-[#0B1F42] leading-snug mt-0.5">
                              {item.name}
                            </h5>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {item.shortDescription}
                          </p>

                          <p className="text-[11px] font-semibold text-slate-500">
                            {item.applicationHint}
                          </p>

                          <div className="mt-auto pt-3 border-t border-slate-100 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#0B1F42] tabular-nums">
                                {logistics.price !== null
                                  ? `${formatBRL(logistics.price)} /un.`
                                  : 'Valor sob consulta'}
                              </span>

                              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F4F7FB]">
                                <button
                                  type="button"
                                  aria-label={`Diminuir quantidade de ${item.name}`}
                                  onClick={() =>
                                    setPartQuantities((prev) => ({
                                      ...prev,
                                      [item.id]: Math.max(1, qty - 1),
                                    }))
                                  }
                                  className="w-7 h-7 flex items-center justify-center text-[#0B1F42] hover:bg-slate-200/70 rounded-l-lg"
                                >
                                  <Minus className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <span className="px-2.5 text-xs font-extrabold text-[#0B1F42] tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Aumentar quantidade de ${item.name}`}
                                  onClick={() =>
                                    setPartQuantities((prev) => ({
                                      ...prev,
                                      [item.id]: Math.min(99, qty + 1),
                                    }))
                                  }
                                  className="w-7 h-7 flex items-center justify-center text-[#0B1F42] hover:bg-slate-200/70 rounded-r-lg"
                                >
                                  <Plus className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {onSelectProduct && (
                              <button
                                type="button"
                                onClick={() => handleInspectCatalogItem(item.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1A4BB8] hover:underline"
                              >
                                <span>Ver medidas completas</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                  Resumo da Solicitação de Peças
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                  <p>
                    <strong>Marca:</strong> {partBrand}
                  </p>
                  <p>
                    <strong>Modelo / Medida:</strong>{' '}
                    {partModel.trim() || 'A confirmar com especialista'}
                  </p>
                  <p>
                    <strong>Peça:</strong>{' '}
                    {
                      PART_CATEGORY_OPTIONS.find((p) => p.id === partCategory)
                        ?.label
                    }
                  </p>
                  <p>
                    <strong>Foto disponível:</strong>{' '}
                    {hasPartPhoto ? 'Sim (enviar no WhatsApp)' : 'Não'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PATH 3: MAINTENANCE - STEP 2 */}
          {selectedPath === 'maintenance' && step === 2 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#EEF4FC] border border-[#1A4BB8]/20 p-4 sm:p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                  Assistência Técnica e Manutenção ClimaSolar
                </p>
                <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                  Conte qual é o equipamento, o problema e sua cidade
                </h3>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42] mb-2">
                    1. Tipo de serviço desejado
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      Object.keys(
                        MAINTENANCE_SERVICE_LABELS
                      ) as MaintenanceServiceType[]
                    ).map((sKey) => {
                      const active = maintServiceType === sKey;
                      return (
                        <button
                          key={sKey}
                          type="button"
                          onClick={() => setMaintServiceType(sKey)}
                          className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-extrabold transition-all ${
                            active
                              ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                              : 'bg-[#F4F7FB] hover:bg-white border-slate-200 text-[#0B1F42]'
                          }`}
                        >
                          {MAINTENANCE_SERVICE_LABELS[sKey]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="maint-brand"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      2. Marca do climatizador
                    </label>
                    <select
                      id="maint-brand"
                      value={maintBrand}
                      onChange={(e) => setMaintBrand(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                    >
                      {BRAND_CHOICES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="maint-model"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Modelo aproximado (opcional)
                    </label>
                    <input
                      id="maint-model"
                      type="text"
                      value={maintModel}
                      onChange={(e) => setMaintModel(e.target.value)}
                      placeholder="Ex.: Roto 80 Touch, portátil ou parede"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="maint-defect"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    3. Defeito ou problema apresentado *
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {DEFECT_QUICK_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setMaintDefect(chip)}
                        className="px-2.5 py-1 rounded-lg bg-[#F4F7FB] hover:bg-[#EEF4FC] border border-slate-200 text-[11px] font-semibold text-[#0B1F42]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="maint-defect"
                    rows={3}
                    value={maintDefect}
                    onChange={(e) => setMaintDefect(e.target.value)}
                    placeholder="Descreva o que está acontecendo com o climatizador..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="maint-city"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    4. Sua cidade / Estado *
                  </label>
                  <input
                    id="maint-city"
                    type="text"
                    value={maintCity}
                    onChange={(e) => setMaintCity(e.target.value)}
                    placeholder="Ex.: Tangará da Serra - MT"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* PATH 3: MAINTENANCE - STEP 3 SUMMARY */}
          {selectedPath === 'maintenance' && step === 3 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-gradient-to-br from-[#07142B] to-[#13387D] text-white p-5 sm:p-6">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FB923C]">
                  Atendimento Técnico Pronto para Envio
                </p>
                <h3 className="mt-1 text-xl font-extrabold">
                  Resumo da sua solicitação de manutenção
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-200">
                  Ao clicar no botão abaixo, nossa equipe técnica recebe todos
                  os dados automaticamente no WhatsApp para agilizar o
                  atendimento.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-sm text-slate-700">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <p>
                    <strong className="text-[#0B1F42]">Serviço:</strong>{' '}
                    {MAINTENANCE_SERVICE_LABELS[maintServiceType]}
                  </p>
                  <p>
                    <strong className="text-[#0B1F42]">Equipamento:</strong>{' '}
                    {maintBrand} {maintModel.trim() ? `· ${maintModel.trim()}` : ''}
                  </p>
                  <p>
                    <strong className="text-[#0B1F42]">Cidade:</strong>{' '}
                    {maintCity.trim()}
                  </p>
                  <p>
                    <strong className="text-[#0B1F42]">Problema relatado:</strong>{' '}
                    {maintDefect.trim()}
                  </p>
                </div>
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                  Dica: se puder, envie também uma foto ou vídeo rápido do
                  climatizador logo após abrir a conversa no WhatsApp.
                </p>
              </div>
            </div>
          )}

          {/* PATH 4: EVENT RENTAL - STEP 2 */}
          {selectedPath === 'event_rental' && step === 2 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#EEF4FC] border border-[#1A4BB8]/20 p-4 sm:p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                  Locação de Climatizadores para Eventos
                </p>
                <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                  Informe o tipo de evento, porte do espaço e data prevista
                </h3>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42] mb-2">
                    1. Tipo de evento
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {EVENT_TYPES.map((ev) => (
                      <button
                        key={ev}
                        type="button"
                        onClick={() => setEventType(ev)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                          eventType === ev
                            ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                            : 'bg-[#F4F7FB] border-slate-200 text-[#0B1F42]'
                        }`}
                      >
                        {ev}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F42] mb-2">
                    2. Local do evento
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['aberto', 'semiaberto', 'fechado'] as OpeningType[]).map(
                      (op) => (
                        <button
                          key={op}
                          type="button"
                          onClick={() => setEventOpening(op)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-extrabold transition-all ${
                            eventOpening === op
                              ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                              : 'bg-[#F4F7FB] border-slate-200 text-[#0B1F42]'
                          }`}
                        >
                          {op === 'semiaberto'
                            ? 'Parcialmente aberto'
                            : OPENING_LABELS[op].label}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="event-area"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      3. Área aproximada do evento (m²)
                    </label>
                    <input
                      id="event-area"
                      type="number"
                      min="0"
                      value={eventAreaStr}
                      onChange={(e) => setEventAreaStr(e.target.value)}
                      placeholder="Ex.: 120"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="event-guests"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Número aproximado de pessoas
                    </label>
                    <input
                      id="event-guests"
                      type="number"
                      min="0"
                      value={eventGuestsStr}
                      onChange={(e) => setEventGuestsStr(e.target.value)}
                      placeholder="Ex.: 100"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="event-date"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      4. Data prevista do evento
                    </label>
                    <input
                      id="event-date"
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="Ex.: 15/12 ou próximo sábado"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="event-city"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      Cidade do evento
                    </label>
                    <input
                      id="event-city"
                      type="text"
                      value={eventCity}
                      onChange={(e) => setEventCity(e.target.value)}
                      placeholder="Ex.: Tangará da Serra - MT"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PATH 4: EVENT RENTAL - STEP 3 SUMMARY & EQUIPMENT REFERENCE */}
          {selectedPath === 'event_rental' && step === 3 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-gradient-to-br from-[#07142B] to-[#13387D] text-white p-5 sm:p-6">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FB923C]">
                  Referência Técnica para Locação de Evento
                </p>
                <h3 className="mt-1 text-xl font-extrabold">
                  Vazão estimada: {formatM3h(eventCalculation.result.requiredAirflowM3h)}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-200">
                  Calculado pela nossa calculadora de vazão considerando{' '}
                  {eventRentalInput.guestsCount} pessoas e espaço{' '}
                  {OPENING_LABELS[eventOpening].label.toLowerCase()}.
                </p>
              </div>

              {eventOptionsList.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                  {eventOptionsList.map(({ tier, badge, option }) => {
                    const isChosen =
                      activeEventChoice?.entry.id === option.entry.id &&
                      activeEventChoice?.quantity === option.quantity;
                    const catalogItem = getCatalogItemForAirflowOption(option);

                    return (
                      <article
                        key={`${tier}-${option.entry.id}`}
                        onClick={() => setSelectedEventTier(tier)}
                        className={`cursor-pointer rounded-2xl bg-white border-2 transition-all flex flex-col overflow-hidden ${
                          isChosen
                            ? 'border-[#EA580C] shadow-md'
                            : 'border-slate-200 hover:border-[#1A4BB8]/60'
                        }`}
                      >
                        <div
                          className={`px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-between ${
                            isChosen
                              ? 'bg-[#EA580C] text-white'
                              : 'bg-[#EEF4FC] text-[#0B1F42]'
                          }`}
                        >
                          <span>{badge}</span>
                          {isChosen && (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="aspect-[4/3] bg-[#F4F7FB] border-b border-slate-100 flex items-center justify-center p-3">
                          <SafeImage
                            src={catalogItem?.image ?? option.entry.image}
                            alt={catalogItem?.imageAlt ?? option.entry.model}
                            className="w-full h-full object-contain"
                            fallbackTitle={option.entry.model}
                          />
                        </div>
                        <div className="p-4 space-y-2 flex-1 flex flex-col">
                          <h5 className="text-sm font-extrabold text-[#0B1F42]">
                            {catalogItem?.name ?? option.entry.model}
                          </h5>
                          <p className="text-xs font-bold text-[#EA580C] tabular-nums">
                            Sugestão: {option.quantity}{' '}
                            {option.quantity === 1 ? 'unidade' : 'unidades'} (
                            {formatM3h(option.totalAirflowM3h)})
                          </p>
                          <p className="text-xs text-slate-600">
                            {catalogItem?.shortDescription ?? option.entry.description}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-2 text-xs text-slate-700">
                <p className="font-extrabold uppercase tracking-wider text-[#1A4BB8]">
                  Resumo para Cotação de Locação
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <p>
                    <strong>Evento:</strong> {eventType} (
                    {OPENING_LABELS[eventOpening].label})
                  </p>
                  <p className="tabular-nums">
                    <strong>Porte:</strong>{' '}
                    {eventRentalInput.areaM2 > 0
                      ? `${formatNumberBR(eventRentalInput.areaM2, 0)} m²`
                      : 'Área estimada pelo público'}{' '}
                    · {eventRentalInput.guestsCount} pessoas
                  </p>
                  <p>
                    <strong>Data:</strong> {eventDate.trim() || 'A definir'}
                  </p>
                  <p>
                    <strong>Cidade:</strong> {eventCity.trim() || 'A informar'}
                  </p>
                </div>
                <p className="text-slate-500 pt-1">
                  Observação: a disponibilidade de unidades portáteis para a data
                  e diárias de locação são confirmadas pela nossa equipe no
                  WhatsApp.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Navigation Bar */}
        <footer className="bg-white border-t border-slate-200 px-5 sm:px-7 py-4 shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F7FB] hover:bg-slate-200/80 border border-slate-200 text-[#0B1F42] text-xs sm:text-sm font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Voltar</span>
            </button>
          ) : (
            <p className="text-xs text-slate-500 font-medium text-center sm:text-left">
              Escolha uma das 5 opções acima para começar.
            </p>
          )}

          {isResultStep ? (
            <a
              href={finalWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-[0_12px_24px_-8px_rgba(22,163,74,0.55)] transition-all hover:-translate-y-0.5 whitespace-nowrap"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>SOLICITAR ORÇAMENTO PELO WHATSAPP</span>
            </a>
          ) : (
            step > 1 && (
              <button
                type="button"
                disabled={
                  coolerMeasureInvalid || maintenanceInvalid || eventInvalid
                }
                onClick={() => setStep((prev) => prev + 1)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#F97316] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-sm transition-colors whitespace-nowrap"
              >
                <span>
                  {step === totalSteps - 1
                    ? 'VER RECOMENDAÇÃO E RESUMO'
                    : 'CONTINUAR'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )
          )}
        </footer>
      </div>
    </div>
  );
}
