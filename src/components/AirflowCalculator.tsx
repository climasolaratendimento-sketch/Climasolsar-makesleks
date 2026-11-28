import { useMemo, useState, useEffect, type FormEvent } from 'react';
import {
  Wind,
  Ruler,
  Maximize2,
  Home,
  Store,
  ShoppingBag,
  Wrench,
  Factory,
  Warehouse,
  Landmark,
  Dumbbell,
  Utensils,
  Sparkles,
  Building2,
  Flame,
  Users,
  Cpu,
  CheckCircle2,
  Sliders,
  Plus,
  Trash2,
  RotateCcw,
  ArrowRight,
  Zap,
  ShieldCheck,
  X,
  Eye,
  Minus,
} from 'lucide-react';
import { CATALOG_ITEMS } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import {
  buildDefaultAirflowModels,
  buildWhatsAppAirflowQuoteMessage,
  calculateAirflowRecommendation,
  DEFAULT_AIRFLOW_PARAMETERS,
  ENVIRONMENT_LABELS,
  formatM3h,
  formatNumberBR,
  HEAT_INTENSITY_LABELS,
  OPENING_LABELS,
  sanitizeAirflowModels,
  sanitizeAirflowParameters,
  type AirflowCalculationInput,
  type AirflowModelEntry,
  type AirflowRecommendationOption,
  type AirflowTechnicalParameters,
  type HeatIntensity,
  type MeasurementMode,
  type ModelCategoryTag,
  type OpeningType,
  type RoomEnvironmentKind,
} from '../utils/airflowCalculator';
import { formatBRL } from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';
import { useToast } from './ToastProvider';

const LOCAL_MODELS_KEY = 'clima_solar_calc_models_v1';
const LOCAL_PARAMS_KEY = 'clima_solar_calc_params_v1';

const ENVIRONMENT_ORDER: Array<{
  id: RoomEnvironmentKind;
  icon: typeof Home;
}> = [
  { id: 'residencia', icon: Home },
  { id: 'comercio', icon: Store },
  { id: 'loja', icon: ShoppingBag },
  { id: 'oficina', icon: Wrench },
  { id: 'industria', icon: Factory },
  { id: 'galpao', icon: Warehouse },
  { id: 'igreja', icon: Landmark },
  { id: 'academia', icon: Dumbbell },
  { id: 'restaurante', icon: Utensils },
  { id: 'salao', icon: Sparkles },
  { id: 'outro', icon: Building2 },
];

interface AirflowCalculatorProps {
  onSelectProduct?: (productId: string) => void;
  onOpenAdmin?: () => void;
}

export function AirflowCalculator({
  onSelectProduct,
  onOpenAdmin,
}: AirflowCalculatorProps) {
  const {
    airflowModels: serverModels,
    airflowParameters: serverParams,
    productOverrides,
    buildConfiguredWhatsAppUrl,
  } = useStoreConfig();
  const { showToast } = useToast();

  // Editable local session overrides layered cleanly over server defaults
  const [localModels, setLocalModels] = useState<AirflowModelEntry[] | null>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_MODELS_KEY);
      if (!raw) return null;
      return sanitizeAirflowModels(JSON.parse(raw)) ?? null;
    } catch {
      return null;
    }
  });

  const [localParams, setLocalParams] =
    useState<AirflowTechnicalParameters | null>(() => {
      try {
        const raw = localStorage.getItem(LOCAL_PARAMS_KEY);
        if (!raw) return null;
        return sanitizeAirflowParameters(JSON.parse(raw));
      } catch {
        return null;
      }
    });

  const activeModels = localModels ?? serverModels;
  const activeParams = localParams ?? serverParams;

  // Form inputs
  const [measurementMode, setMeasurementMode] =
    useState<MeasurementMode>('area');
  const [areaStr, setAreaStr] = useState('80');
  const [ceilingStr, setCeilingStr] = useState('3.2');
  const [lengthStr, setLengthStr] = useState('12');
  const [widthStr, setWidthStr] = useState('8');
  const [heightStr, setHeightStr] = useState('4');

  const [environment, setEnvironment] =
    useState<RoomEnvironmentKind>('comercio');
  const [opening, setOpening] = useState<OpeningType>('semiaberto');
  const [heatIntensity, setHeatIntensity] = useState<HeatIntensity>('media');
  const [peopleCount, setPeopleCount] = useState(15);
  const [hasHeatEquipment, setHasHeatEquipment] = useState(false);

  // Allow user to click an alternative card to promote it in CTA preview
  const [selectedTier, setSelectedTier] = useState<
    'recommended' | 'economical' | 'highPower'
  >('recommended');

  // Editable Database & Parameters Modal State
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [managerTab, setManagerTab] = useState<'models' | 'params'>('models');
  const [draftModels, setDraftModels] = useState<AirflowModelEntry[]>([]);
  const [draftParams, setDraftParams] =
    useState<AirflowTechnicalParameters>(DEFAULT_AIRFLOW_PARAMETERS);
  const [customDetailModal, setCustomDetailModal] =
    useState<AirflowRecommendationOption | null>(null);

  // New model form state inside Manager
  const [newBrand, setNewBrand] = useState('Rotoplast');
  const [newModelName, setNewModelName] = useState('');
  const [newAirflow, setNewAirflow] = useState('');
  const [newPowerKw, setNewPowerKw] = useState('');
  const [newCategoryTag, setNewCategoryTag] =
    useState<ModelCategoryTag>('industrial');
  const [newImage, setNewImage] = useState('/assets/rotoplast/roto-80-touch.png');
  const [newDesc, setNewDesc] = useState('');
  const [newChars, setNewChars] = useState('');

  useEffect(() => {
    if (isManagerOpen) {
      setDraftModels(activeModels);
      setDraftParams(activeParams);
    }
  }, [isManagerOpen, activeModels, activeParams]);

  const parseDecimal = (v: string) => {
    const num = Number(v.replace(',', '.'));
    return Number.isFinite(num) && num >= 0 ? num : 0;
  };

  const calcInput: AirflowCalculationInput = useMemo(
    () => ({
      measurementMode,
      areaM2Input: parseDecimal(areaStr),
      ceilingHeightMInput: parseDecimal(ceilingStr),
      lengthMInput: parseDecimal(lengthStr),
      widthMInput: parseDecimal(widthStr),
      heightMInput: parseDecimal(heightStr),
      environment,
      opening,
      heatIntensity,
      peopleCount,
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

  const result = useMemo(
    () =>
      calculateAirflowRecommendation(
        calcInput,
        activeModels,
        activeParams,
        productOverrides
      ),
    [calcInput, activeModels, activeParams, productOverrides]
  );

  // Validation checks
  const validationError = useMemo(() => {
    if (measurementMode === 'area') {
      if (calcInput.areaM2Input <= 0) {
        return 'Informe uma área total maior que 0 m².';
      }
      if (calcInput.ceilingHeightMInput <= 0) {
        return 'Informe a altura do pé-direito em metros.';
      }
    } else {
      if (calcInput.lengthMInput <= 0 || calcInput.widthMInput <= 0) {
        return 'Informe comprimento e largura maiores que 0 m.';
      }
      if (calcInput.heightMInput <= 0) {
        return 'Informe a altura do ambiente em metros.';
      }
    }
    if (activeModels.filter((m) => m.active).length === 0) {
      return 'Ative ao menos um modelo de climatizador no banco de modelos.';
    }
    return null;
  }, [measurementMode, calcInput, activeModels]);

  const activeChoice: AirflowRecommendationOption | null = useMemo(() => {
    if (selectedTier === 'economical' && result.economicalAlternative) {
      return result.economicalAlternative;
    }
    if (selectedTier === 'highPower' && result.highPowerAlternative) {
      return result.highPowerAlternative;
    }
    return result.recommended;
  }, [selectedTier, result]);

  useEffect(() => {
    setSelectedTier('recommended');
  }, [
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
  ]);

  const whatsappUrl = useMemo(
    () =>
      buildConfiguredWhatsAppUrl(
        buildWhatsAppAirflowQuoteMessage({
          input: calcInput,
          result,
          selectedOption: activeChoice,
        })
      ),
    [buildConfiguredWhatsAppUrl, calcInput, result, activeChoice]
  );

  const handleViewRecommended = (opt: AirflowRecommendationOption) => {
    if (
      opt.entry.productId &&
      CATALOG_ITEMS.some((item) => item.id === opt.entry.productId) &&
      onSelectProduct
    ) {
      onSelectProduct(opt.entry.productId);
      return;
    }
    setCustomDetailModal(opt);
  };

  const handleAddModel = (e: FormEvent) => {
    e.preventDefault();
    const airflowVal = Math.round(Number(newAirflow));
    if (!newBrand.trim() || !newModelName.trim() || !Number.isFinite(airflowVal) || airflowVal < 500) {
      showToast({
        title: 'Dados incompletos',
        description: 'Informe marca, modelo e vazão válida (mínimo 500 m³/h).',
        variant: 'warning',
      });
      return;
    }
    const powerVal = newPowerKw.trim() ? Number(newPowerKw.replace(',', '.')) : null;
    const entry: AirflowModelEntry = {
      id: `custom-${Date.now()}`,
      brand: newBrand.trim(),
      model: newModelName.trim(),
      airflowM3h: airflowVal,
      categoryTag: newCategoryTag,
      powerKw: powerVal && Number.isFinite(powerVal) && powerVal > 0 ? powerVal : null,
      price: null,
      image: newImage.trim() || '/assets/rotoplast/roto-80-touch.png',
      description:
        newDesc.trim() ||
        `Climatizador ${newBrand.trim()} ${newModelName.trim()} com vazão nominal de ${formatM3h(airflowVal)}.`,
      characteristics: newChars
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
      active: true,
    };

    setDraftModels((prev) =>
      [...prev, entry].sort((a, b) => a.airflowM3h - b.airflowM3h)
    );
    setNewModelName('');
    setNewAirflow('');
    setNewPowerKw('');
    setNewDesc('');
    setNewChars('');
    showToast({
      title: 'Modelo adicionado à lista',
      description: 'Clique em "Aplicar alterações" para recalcular com este modelo.',
      variant: 'info',
    });
  };

  const handleSaveLocalManager = () => {
    const cleanModels =
      sanitizeAirflowModels(draftModels) ?? buildDefaultAirflowModels();
    const cleanParams = sanitizeAirflowParameters(draftParams);
    setLocalModels(cleanModels);
    setLocalParams(cleanParams);
    try {
      localStorage.setItem(LOCAL_MODELS_KEY, JSON.stringify(cleanModels));
      localStorage.setItem(LOCAL_PARAMS_KEY, JSON.stringify(cleanParams));
    } catch {
      // ignore storage quota errors
    }
    setIsManagerOpen(false);
    showToast({
      title: 'Banco de modelos atualizado',
      description:
        'A calculadora já está usando os novos modelos e parâmetros configurados.',
      variant: 'success',
    });
  };

  const handleResetLocalManager = () => {
    localStorage.removeItem(LOCAL_MODELS_KEY);
    localStorage.removeItem(LOCAL_PARAMS_KEY);
    setLocalModels(null);
    setLocalParams(null);
    setDraftModels(serverModels);
    setDraftParams(serverParams);
    showToast({
      title: 'Padrões restaurados',
      description: 'Modelos e taxas técnicas voltaram aos valores padrão da loja.',
      variant: 'info',
    });
  };

  const formattedRequired =
    result.requiredAirflowM3h > 0
      ? result.requiredAirflowM3h.toLocaleString('pt-BR')
      : '0';

  return (
    <section
      id="calculadora-vazao"
      aria-labelledby="airflow-calculator-heading"
      className="scroll-mt-20 mb-12 sm:mb-14 rounded-3xl border border-[#CBD8EB] bg-white shadow-[0_20px_52px_-22px_rgba(11,31,66,0.18)] overflow-hidden"
    >
      {/* Top Navy Tech Header */}
      <div className="px-5 sm:px-8 py-6 sm:py-7 bg-gradient-to-r from-[#0B1F42] via-[#102C5C] to-[#16418A] text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-bold text-[#FDBA74] tracking-wider uppercase">
              Dimensionamento Inteligente ClimaSolar
            </p>
            <h2
              id="airflow-calculator-heading"
              className="mt-1.5 text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold tracking-tight text-white leading-tight text-balance"
            >
              CLIMASOLAR – DESCUBRA O CLIMATIZADOR IDEAL PARA SEU AMBIENTE.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#D6E6FF] leading-relaxed max-w-2xl">
              Informe a metragem ou as dimensões exatas, características de calor e
              ocupação para calcular a vazão em m³/h e receber a indicação ideal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsManagerOpen(true)}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Sliders className="w-4 h-4 text-[#FB923C]" aria-hidden="true" />
              <span>Modelos e Parâmetros ({activeModels.filter((m) => m.active).length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Responsive Calculator Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT COLUMN: Interactive Inputs */}
        <div className="lg:col-span-7 p-5 sm:p-8 space-y-7 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-[#F8FBFF]">
          {/* STEP 1: Medidas */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <h3 className="text-sm sm:text-base font-extrabold text-[#0B1F42]">
                01. Tamanho do ambiente
              </h3>
              <span className="text-xs font-semibold text-[#1A4BB8] tabular-nums">
                {result.areaM2 > 0
                  ? `${formatNumberBR(result.areaM2, 1)} m² · ${formatNumberBR(result.volumeM3, 1)} m³`
                  : 'Preencha as medidas'}
              </span>
            </div>

            {/* Option 1 vs Option 2 Segmented Selector */}
            <div
              role="tablist"
              aria-label="Modo de entrada das medidas"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[#E8F1FF] border border-[#C7DCF9]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={measurementMode === 'area'}
                onClick={() => setMeasurementMode('area')}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl text-left transition-all duration-150 flex items-center gap-3 ${
                  measurementMode === 'area'
                    ? 'bg-[#0B1F42] text-white shadow-sm'
                    : 'text-[#0B1F42] hover:bg-white/70'
                }`}
              >
                <Maximize2
                  className={`w-4 h-4 shrink-0 ${
                    measurementMode === 'area' ? 'text-[#FB923C]' : 'text-[#1A4BB8]'
                  }`}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold tracking-wide">
                    OPÇÃO 1 – INFORMAR METRAGEM
                  </span>
                  <span
                    className={`block text-[11px] truncate ${
                      measurementMode === 'area' ? 'text-[#CBD9F2]' : 'text-slate-600'
                    }`}
                  >
                    Área total em m² e pé-direito
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={measurementMode === 'dimensions'}
                onClick={() => setMeasurementMode('dimensions')}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl text-left transition-all duration-150 flex items-center gap-3 ${
                  measurementMode === 'dimensions'
                    ? 'bg-[#0B1F42] text-white shadow-sm'
                    : 'text-[#0B1F42] hover:bg-white/70'
                }`}
              >
                <Ruler
                  className={`w-4 h-4 shrink-0 ${
                    measurementMode === 'dimensions'
                      ? 'text-[#FB923C]'
                      : 'text-[#1A4BB8]'
                  }`}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold tracking-wide">
                    OPÇÃO 2 – INFORMAR MEDIDAS
                  </span>
                  <span
                    className={`block text-[11px] truncate ${
                      measurementMode === 'dimensions'
                        ? 'text-[#CBD9F2]'
                        : 'text-slate-600'
                    }`}
                  >
                    Comprimento × Largura × Altura
                  </span>
                </span>
              </button>
            </div>

            {/* Dynamic Dimension Inputs */}
            {measurementMode === 'area' ? (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="block text-xs font-bold text-[#0B1F42] mb-1.5">
                    Área total do ambiente (m²)
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={areaStr}
                    onChange={(e) => setAreaStr(e.target.value)}
                    placeholder="Ex.: 120"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#BBD0EC] bg-white text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-[#0B1F42] mb-1.5">
                    Altura / Pé-direito (metros)
                  </span>
                  <input
                    type="number"
                    min="2"
                    max="25"
                    step="0.1"
                    value={ceilingStr}
                    onChange={(e) => setCeilingStr(e.target.value)}
                    placeholder="Ex.: 3.5"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#BBD0EC] bg-white text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                  />
                </label>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <span className="block text-xs font-bold text-[#0B1F42] mb-1.5">
                    Comprimento (m)
                  </span>
                  <input
                    type="number"
                    min="0.5"
                    step="0.1"
                    value={lengthStr}
                    onChange={(e) => setLengthStr(e.target.value)}
                    placeholder="Ex.: 15"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#BBD0EC] bg-white text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-[#0B1F42] mb-1.5">
                    Largura (m)
                  </span>
                  <input
                    type="number"
                    min="0.5"
                    step="0.1"
                    value={widthStr}
                    onChange={(e) => setWidthStr(e.target.value)}
                    placeholder="Ex.: 10"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#BBD0EC] bg-white text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-[#0B1F42] mb-1.5">
                    Altura (m)
                  </span>
                  <input
                    type="number"
                    min="2"
                    max="25"
                    step="0.1"
                    value={heightStr}
                    onChange={(e) => setHeightStr(e.target.value)}
                    placeholder="Ex.: 4.5"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#BBD0EC] bg-white text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                  />
                </label>
              </div>
            )}

            {/* Instant Computed Area & Volume Bar */}
            <div className="mt-3.5 grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-white border border-[#D4E2F4]">
              <div>
                <span className="block text-[11px] font-bold text-slate-500">
                  Área calculada
                </span>
                <span className="text-base sm:text-lg font-extrabold text-[#0B1F42] tabular-nums">
                  {formatNumberBR(result.areaM2, 1)} m²
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-bold text-slate-500">
                  Volume total do ambiente
                </span>
                <span className="text-base sm:text-lg font-extrabold text-[#1A4BB8] tabular-nums">
                  {formatNumberBR(result.volumeM3, 1)} m³
                </span>
              </div>
            </div>
          </div>

          {/* STEP 2: Tipo de Ambiente */}
          <div className="pt-5 border-t border-slate-200/80">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0B1F42] mb-3">
              02. Tipo de ambiente
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {ENVIRONMENT_ORDER.map(({ id, icon: Icon }) => {
                const meta = ENVIRONMENT_LABELS[id];
                const active = environment === id;
                const rate = activeParams.environmentRates[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setEnvironment(id)}
                    className={`min-h-[60px] p-2.5 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between gap-1 ${
                      active
                        ? 'bg-[#0B1F42] border-[#0B1F42] text-white shadow-sm'
                        : 'bg-white hover:bg-[#EAF3FF] border-[#D4E2F4] text-[#0B1F42]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#FB923C]' : 'text-[#1A4BB8]'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          active ? 'text-[#93C5FD]' : 'text-slate-400'
                        }`}
                      >
                        {rate}×/h
                      </span>
                    </div>
                    <span className="text-xs font-extrabold leading-tight truncate">
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 3: Condições Térmicas, Abertura, Pessoas e Máquinas */}
          <div className="pt-5 border-t border-slate-200/80 space-y-5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#0B1F42]">
              03. Características do espaço e carga térmica
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Opening */}
              <div>
                <p className="text-xs font-bold text-[#0B1F42] mb-2">
                  Ventilação / Abertura do ambiente
                </p>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white border border-[#D4E2F4]">
                  {(['fechado', 'semiaberto', 'aberto'] as OpeningType[]).map(
                    (op) => {
                      const active = opening === op;
                      return (
                        <button
                          key={op}
                          type="button"
                          onClick={() => setOpening(op)}
                          className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#1A4BB8] text-white shadow-2xs'
                              : 'text-slate-600 hover:text-[#0B1F42] hover:bg-[#F1F6FE]'
                          }`}
                        >
                          {OPENING_LABELS[op].label}
                        </button>
                      );
                    }
                  )}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {OPENING_LABELS[opening].description}
                </p>
              </div>

              {/* Heat Intensity */}
              <div>
                <p className="text-xs font-bold text-[#0B1F42] mb-2">
                  Intensidade de calor no local
                </p>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white border border-[#D4E2F4]">
                  {(['baixa', 'media', 'alta'] as HeatIntensity[]).map((lvl) => {
                    const active = heatIntensity === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setHeatIntensity(lvl)}
                        className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                          active
                            ? lvl === 'alta'
                              ? 'bg-[#EA580C] text-white shadow-2xs'
                              : 'bg-[#0B1F42] text-white shadow-2xs'
                            : 'text-slate-600 hover:text-[#0B1F42] hover:bg-[#F1F6FE]'
                        }`}
                      >
                        <Flame
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active
                              ? 'text-white'
                              : lvl === 'alta'
                                ? 'text-[#EA580C]'
                                : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{HEAT_INTENSITY_LABELS[lvl].label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {HEAT_INTENSITY_LABELS[heatIntensity].description}
                </p>
              </div>
            </div>

            {/* People & Heat-generating machines */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-white border border-[#D4E2F4]">
                <label
                  htmlFor="calc-people-count"
                  className="flex items-center gap-2 text-xs font-bold text-[#0B1F42] mb-2"
                >
                  <Users className="w-4 h-4 text-[#1A4BB8]" aria-hidden="true" />
                  <span>Quantidade aproximada de pessoas</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Reduzir quantidade de pessoas"
                    onClick={() => setPeopleCount((p) => Math.max(0, p - 5))}
                    className="min-w-[40px] min-h-[40px] rounded-xl border border-[#D4E2F4] bg-[#F4F8FF] hover:bg-[#E8F1FF] text-[#0B1F42] inline-flex items-center justify-center font-bold"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id="calc-people-count"
                    type="number"
                    min="0"
                    max="5000"
                    value={peopleCount}
                    onChange={(e) =>
                      setPeopleCount(Math.max(0, Math.round(Number(e.target.value) || 0)))
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#BBD0EC] bg-white text-center text-sm font-extrabold text-[#0B1F42] tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label="Aumentar quantidade de pessoas"
                    onClick={() => setPeopleCount((p) => Math.min(5000, p + 5))}
                    className="min-w-[40px] min-h-[40px] rounded-xl border border-[#D4E2F4] bg-[#F4F8FF] hover:bg-[#E8F1FF] text-[#0B1F42] inline-flex items-center justify-center font-bold"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-[#D4E2F4] flex flex-col justify-between">
                <p className="flex items-center gap-2 text-xs font-bold text-[#0B1F42] mb-2">
                  <Cpu className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  <span>Máquinas ou equipamentos que geram calor?</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHasHeatEquipment(false)}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-extrabold transition-colors ${
                      !hasHeatEquipment
                        ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                        : 'bg-[#F4F8FF] border-[#D4E2F4] text-slate-700 hover:bg-[#E8F1FF]'
                    }`}
                  >
                    Não
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasHeatEquipment(true)}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-extrabold transition-colors ${
                      hasHeatEquipment
                        ? 'bg-[#EA580C] border-[#EA580C] text-white'
                        : 'bg-[#F4F8FF] border-[#D4E2F4] text-slate-700 hover:bg-[#FFF7ED]'
                    }`}
                  >
                    Sim (geram calor)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Visual Engineering Result & Conversion */}
        <div className="lg:col-span-5 p-5 sm:p-8 bg-white flex flex-col justify-between gap-6">
          {validationError ? (
            <div className="my-auto p-6 rounded-2xl border border-[#FDBA74] bg-[#FFF7ED] text-center space-y-2">
              <p className="text-sm font-extrabold text-[#9A3412]">
                {validationError}
              </p>
              <p className="text-xs text-[#9A3412]/90">
                Preencha os campos ao lado para calcular a vazão e indicar o
                climatizador adequado.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Primary Airflow Metric Banner */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0B1F42] to-[#173E85] p-5 text-white shadow-[0_14px_30px_-14px_rgba(11,31,66,0.45)]">
                <p className="text-[11px] font-extrabold text-[#FDBA74] tracking-wider uppercase">
                  SEU AMBIENTE PRECISA DE:
                </p>
                <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-white">
                    {formattedRequired} m³/h
                  </span>
                  <span className="text-xs font-semibold text-[#CBE0FF]">
                    de vazão estimada
                  </span>
                </div>

                <div className="mt-3.5 pt-3 border-t border-white/15 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="block text-[10px] text-[#B6CFF7]">
                      Metragem
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatNumberBR(result.areaM2, 1)} m²
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#B6CFF7]">
                      Volume total
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatNumberBR(result.volumeM3, 0)} m³
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#B6CFF7]">
                      Renovação/h
                    </span>
                    <span className="font-bold tabular-nums text-[#FDBA74]">
                      {formatNumberBR(result.effectiveRenewalRate, 1)}×/h
                    </span>
                  </div>
                </div>
              </div>

              {/* Active Recommended Model Card */}
              {activeChoice && (
                <div className="rounded-2xl border border-[#C7DCF9] bg-[#F5F9FF] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-[#EA580C] uppercase tracking-wider">
                      {selectedTier === 'recommended'
                        ? 'CLIMATIZADOR RECOMENDADO:'
                        : selectedTier === 'economical'
                          ? 'ALTERNATIVA MAIS ECONÔMICA:'
                          : 'ALTERNATIVA DE MAIOR POTÊNCIA:'}
                    </p>
                    {selectedTier !== 'recommended' && (
                      <button
                        type="button"
                        onClick={() => setSelectedTier('recommended')}
                        className="text-[11px] font-bold text-[#1A4BB8] hover:underline whitespace-nowrap"
                      >
                        Voltar ao principal
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white border border-[#D4E2F4] shrink-0 overflow-hidden flex items-center justify-center">
                      <SafeImage
                        src={activeChoice.entry.image}
                        alt={`${activeChoice.entry.brand} ${activeChoice.entry.model}`}
                        className="w-full h-full object-contain p-2"
                        fallbackTitle={activeChoice.entry.model}
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-bold text-[#1A4BB8]">
                        {activeChoice.entry.brand}
                      </p>
                      <h4 className="text-lg sm:text-xl font-extrabold text-[#0B1F42] leading-tight">
                        {activeChoice.entry.model}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                        <span className="font-bold text-[#0B1F42]">
                          {formatM3h(activeChoice.entry.airflowM3h)} / un.
                        </span>
                        {activeChoice.entry.powerKw && (
                          <span>
                            {formatNumberBR(activeChoice.entry.powerKw, 2)} kWh
                          </span>
                        )}
                        {activeChoice.unitPrice !== null && (
                          <span className="font-bold text-[#16A34A]">
                            {formatBRL(activeChoice.unitPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quantity & Total Delivered Flow */}
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-white border border-[#D4E2F4]">
                    <div>
                      <span className="block text-[11px] font-extrabold text-slate-500 uppercase">
                        QUANTIDADE INDICADA:
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-[#0B1F42] tabular-nums">
                        {activeChoice.quantity}{' '}
                        {activeChoice.quantity === 1
                          ? 'equipamento'
                          : 'equipamentos'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-extrabold text-slate-500 uppercase">
                        VAZÃO ENTREGUE:
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-[#1A4BB8] tabular-nums">
                        {formatM3h(activeChoice.totalAirflowM3h)}
                      </span>
                    </div>
                  </div>

                  {activeChoice.entry.characteristics.length > 0 && (
                    <ul className="space-y-1 text-xs text-slate-700">
                      {activeChoice.entry.characteristics.slice(0, 3).map((char) => (
                        <li key={char} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{char}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Consultative Reason */}
                  <p className="text-xs text-slate-700 leading-relaxed pt-2 border-t border-[#D4E2F4]">
                    {result.explanation}
                  </p>
                </div>
              )}

              {/* Economic & High-Power Alternatives */}
              {(result.economicalAlternative || result.highPowerAlternative) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {result.economicalAlternative && (
                    <button
                      type="button"
                      onClick={() => setSelectedTier('economical')}
                      className={`p-3.5 rounded-2xl border text-left transition-all duration-150 ${
                        selectedTier === 'economical'
                          ? 'bg-[#FFF7ED] border-[#EA580C] ring-1 ring-[#EA580C]'
                          : 'bg-[#F8FBFF] hover:bg-white border-[#D4E2F4]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#16A34A]">
                        <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Alternativa mais econômica</span>
                      </div>
                      <p className="mt-1 text-xs font-extrabold text-[#0B1F42] truncate">
                        {result.economicalAlternative.quantity}×{' '}
                        {result.economicalAlternative.entry.model}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                        {formatM3h(result.economicalAlternative.totalAirflowM3h)}
                        {result.economicalAlternative.totalPowerKw
                          ? ` · ${formatNumberBR(result.economicalAlternative.totalPowerKw, 2)} kWh`
                          : ''}
                      </p>
                    </button>
                  )}

                  {result.highPowerAlternative && (
                    <button
                      type="button"
                      onClick={() => setSelectedTier('highPower')}
                      className={`p-3.5 rounded-2xl border text-left transition-all duration-150 ${
                        selectedTier === 'highPower'
                          ? 'bg-[#FFF7ED] border-[#EA580C] ring-1 ring-[#EA580C]'
                          : 'bg-[#F8FBFF] hover:bg-white border-[#D4E2F4]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#EA580C]">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Alternativa maior potência</span>
                      </div>
                      <p className="mt-1 text-xs font-extrabold text-[#0B1F42] truncate">
                        {result.highPowerAlternative.quantity}×{' '}
                        {result.highPowerAlternative.entry.model}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                        {formatM3h(result.highPowerAlternative.totalAirflowM3h)} ·{' '}
                        {result.highPowerAlternative.coveragePercent}% da meta
                      </p>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Sales Conversion CTAs */}
          <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
            {activeChoice && !validationError && (
              <button
                type="button"
                onClick={() => handleViewRecommended(activeChoice)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B1F42] hover:bg-[#1A4BB8] text-white text-xs sm:text-sm font-extrabold tracking-wide transition-colors shadow-xs"
              >
                <Eye className="w-4 h-4 text-[#FB923C] shrink-0" aria-hidden="true" />
                <span>VER CLIMATIZADOR RECOMENDADO</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold tracking-wide transition-colors shadow-[0_10px_24px_-8px_rgba(22,163,74,0.45)]"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>SOLICITAR ORÇAMENTO PELO WHATSAPP</span>
            </a>
          </div>
        </div>
      </div>

      {/* Custom Model Detail Fallback Modal (for non-catalog custom models) */}
      {customDetailModal && (
        <div
          className="fixed inset-0 z-50 bg-[#07142B]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setCustomDetailModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B1F42] text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-[#FDBA74]">
                  {customDetailModal.entry.brand}
                </p>
                <h4 className="text-base font-extrabold">
                  {customDetailModal.entry.model}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setCustomDetailModal(null)}
                aria-label="Fechar detalhes"
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="aspect-[16/9] rounded-2xl bg-[#F4F7FB] border border-slate-200 overflow-hidden flex items-center justify-center">
                <SafeImage
                  src={customDetailModal.entry.image}
                  alt={customDetailModal.entry.model}
                  className="w-full h-full object-contain p-4"
                  fallbackTitle={customDetailModal.entry.model}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F4F7FB]">
                  <span className="block text-slate-500 font-semibold">Vazão nominal</span>
                  <span className="font-extrabold text-[#0B1F42] tabular-nums">
                    {formatM3h(customDetailModal.entry.airflowM3h)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#F4F7FB]">
                  <span className="block text-slate-500 font-semibold">Quantidade indicada</span>
                  <span className="font-extrabold text-[#1A4BB8] tabular-nums">
                    {customDetailModal.quantity} un.
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {customDetailModal.entry.description}
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>SOLICITAR ORÇAMENTO PELO WHATSAPP</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Editable Model Bank & Technical Parameters Manager Drawer/Modal */}
      {isManagerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07142B]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsManagerOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[90dvh] rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B1F42] text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-[#FDBA74] uppercase tracking-wider">
                  Configuração da Calculadora ClimaSolar
                </p>
                <h3 className="text-base sm:text-lg font-extrabold">
                  Banco de Modelos Editável & Parâmetros Técnicos
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                aria-label="Fechar gerenciador"
                className="p-2 rounded-xl hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 bg-[#F4F8FF] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setManagerTab('models')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                    managerTab === 'models'
                      ? 'bg-[#0B1F42] text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  Modelos ({draftModels.length})
                </button>
                <button
                  type="button"
                  onClick={() => setManagerTab('params')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                    managerTab === 'params'
                      ? 'bg-[#0B1F42] text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  Parâmetros Técnicos
                </button>
              </div>

              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setIsManagerOpen(false);
                    onOpenAdmin();
                  }}
                  className="text-xs font-bold text-[#1A4BB8] hover:underline"
                >
                  Publicar para todos os clientes no Admin →
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {managerTab === 'models' ? (
                <>
                  {/* Add New Model Form */}
                  <form
                    onSubmit={handleAddModel}
                    className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#C7DCF9] space-y-3"
                  >
                    <p className="text-xs font-extrabold text-[#0B1F42] flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      <span>Cadastrar novo climatizador na calculadora</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={newBrand}
                        onChange={(e) => setNewBrand(e.target.value)}
                        placeholder="Marca (ex.: Rotoplast, Ecoclima)"
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold"
                      />
                      <input
                        type="text"
                        value={newModelName}
                        onChange={(e) => setNewModelName(e.target.value)}
                        placeholder="Modelo (ex.: Eco 400 Industrial)"
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold"
                      />
                      <input
                        type="number"
                        min="500"
                        value={newAirflow}
                        onChange={(e) => setNewAirflow(e.target.value)}
                        placeholder="Vazão (m³/h) — ex.: 35000"
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold tabular-nums"
                      />
                      <select
                        value={newCategoryTag}
                        onChange={(e) =>
                          setNewCategoryTag(e.target.value as ModelCategoryTag)
                        }
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold"
                      >
                        <option value="portatil">Portátil</option>
                        <option value="industrial">Industrial / Parede</option>
                        <option value="teto">Industrial Teto</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={newPowerKw}
                        onChange={(e) => setNewPowerKw(e.target.value)}
                        placeholder="Consumo kWh (opcional)"
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold tabular-nums"
                      />
                      <input
                        type="text"
                        value={newImage}
                        onChange={(e) => setNewImage(e.target.value)}
                        placeholder="URL ou caminho da foto"
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold"
                      />
                      <input
                        type="text"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        placeholder="Descrição resumida"
                        className="sm:col-span-2 min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold"
                      />
                      <input
                        type="text"
                        value={newChars}
                        onChange={(e) => setNewChars(e.target.value)}
                        placeholder="Características (separadas por vírgula)"
                        className="min-h-[38px] px-3 rounded-lg border border-[#C2D3E8] bg-white font-semibold"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar modelo</span>
                    </button>
                  </form>

                  {/* Existing Editable List */}
                  <div className="space-y-2">
                    {draftModels.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="p-3 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={entry.active}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setDraftModels((prev) =>
                                prev.map((m, i) =>
                                  i === idx ? { ...m, active: checked } : m
                                )
                              );
                            }}
                            aria-label={`Ativar modelo ${entry.model}`}
                            className="w-4 h-4 accent-[#0B1F42] shrink-0"
                          />
                          <div className="w-11 h-11 rounded-lg bg-[#F4F7FB] border border-slate-200 shrink-0 overflow-hidden">
                            <SafeImage
                              src={entry.image}
                              alt={entry.model}
                              className="w-full h-full object-contain p-1"
                              fallbackTitle={entry.model}
                            />
                          </div>
                          <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={entry.brand}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftModels((prev) =>
                                  prev.map((m, i) =>
                                    i === idx ? { ...m, brand: val } : m
                                  )
                                );
                              }}
                              aria-label="Marca"
                              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 text-xs font-bold text-[#1A4BB8]"
                            />
                            <input
                              type="text"
                              value={entry.model}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftModels((prev) =>
                                  prev.map((m, i) =>
                                    i === idx ? { ...m, model: val } : m
                                  )
                                );
                              }}
                              aria-label="Nome do modelo"
                              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 text-xs font-extrabold text-[#0B1F42]"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="500"
                                value={entry.airflowM3h}
                                onChange={(e) => {
                                  const val = Math.max(
                                    500,
                                    Math.round(Number(e.target.value) || 500)
                                  );
                                  setDraftModels((prev) =>
                                    prev.map((m, i) =>
                                      i === idx ? { ...m, airflowM3h: val } : m
                                    )
                                  );
                                }}
                                aria-label="Vazão em m³/h"
                                className="w-full min-h-[34px] px-2.5 rounded-lg border border-slate-200 text-xs font-bold tabular-nums text-[#0B1F42]"
                              />
                              <span className="text-[11px] font-bold text-slate-500 shrink-0">
                                m³/h
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setDraftModels((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={`Remover ${entry.model}`}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] inline-flex items-center justify-center gap-1 text-xs font-bold shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-5 text-xs">
                  <div>
                    <h4 className="font-extrabold text-[#0B1F42] mb-2.5">
                      Taxa base de renovação de ar por hora (trocas/h)
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {ENVIRONMENT_ORDER.map(({ id }) => (
                        <label
                          key={id}
                          className="p-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] block"
                        >
                          <span className="block font-bold text-[#0B1F42] mb-1">
                            {ENVIRONMENT_LABELS[id].label}
                          </span>
                          <input
                            type="number"
                            min="5"
                            max="90"
                            step="1"
                            value={draftParams.environmentRates[id]}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 10;
                              setDraftParams((prev) => ({
                                ...prev,
                                environmentRates: {
                                  ...prev.environmentRates,
                                  [id]: val,
                                },
                              }));
                            }}
                            className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-white font-extrabold tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 bg-[#F8FBFF] block">
                      <span className="block font-bold text-[#0B1F42] mb-1">
                        Vazão adicional por pessoa (m³/h)
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="500"
                        value={draftParams.airflowPerPersonM3h}
                        onChange={(e) =>
                          setDraftParams((prev) => ({
                            ...prev,
                            airflowPerPersonM3h: Number(e.target.value) || 0,
                          }))
                        }
                        className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-white font-extrabold tabular-nums"
                      />
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-[#F8FBFF] block">
                      <span className="block font-bold text-[#0B1F42] mb-1">
                        Acréscimo p/ máquinas térmicas (%)
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="80"
                        value={draftParams.heatEquipmentBoostPercent}
                        onChange={(e) =>
                          setDraftParams((prev) => ({
                            ...prev,
                            heatEquipmentBoostPercent: Number(e.target.value) || 0,
                          }))
                        }
                        className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-white font-extrabold tabular-nums"
                      />
                    </label>
                    <label className="p-3 rounded-xl border border-slate-200 bg-[#F8FBFF] block">
                      <span className="block font-bold text-[#0B1F42] mb-1">
                        Fator espaço aberto (multiplicador)
                      </span>
                      <input
                        type="number"
                        step="0.05"
                        min="1"
                        max="2.5"
                        value={draftParams.openingMultipliers.aberto}
                        onChange={(e) =>
                          setDraftParams((prev) => ({
                            ...prev,
                            openingMultipliers: {
                              ...prev.openingMultipliers,
                              aberto: Number(e.target.value) || 1.4,
                            },
                          }))
                        }
                        className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-white font-extrabold tabular-nums"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetLocalManager}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar padrões</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsManagerOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveLocalManager}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-[#0B1F42] hover:bg-[#1A4BB8] text-white text-xs font-extrabold"
                >
                  Aplicar alterações na calculadora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
