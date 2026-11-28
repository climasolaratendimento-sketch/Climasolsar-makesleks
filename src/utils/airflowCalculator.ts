import { CATALOG_ITEMS, type CatalogItem } from '../data/catalog.ts';
import { formatBRL, type ProductOverride } from './productLogistics.ts';

export type RoomEnvironmentKind =
  | 'residencia'
  | 'comercio'
  | 'loja'
  | 'oficina'
  | 'industria'
  | 'galpao'
  | 'igreja'
  | 'academia'
  | 'restaurante'
  | 'salao'
  | 'outro';

export type OpeningType = 'fechado' | 'semiaberto' | 'aberto';
export type HeatIntensity = 'baixa' | 'media' | 'alta';
export type MeasurementMode = 'area' | 'dimensions';
export type ModelCategoryTag = 'portatil' | 'industrial' | 'teto';

export interface AirflowModelEntry {
  id: string;
  productId?: string;
  brand: string;
  model: string;
  airflowM3h: number;
  categoryTag: ModelCategoryTag;
  powerKw?: number | null;
  price?: number | null;
  image: string;
  description: string;
  characteristics: string[];
  active: boolean;
}

export interface AirflowTechnicalParameters {
  environmentRates: Record<RoomEnvironmentKind, number>;
  openingMultipliers: Record<OpeningType, number>;
  heatMultipliers: Record<HeatIntensity, number>;
  highCeilingThresholdM: number;
  highCeilingBoostPercent: number;
  airflowPerPersonM3h: number;
  heatEquipmentBoostPercent: number;
}

export interface AirflowCalculationInput {
  measurementMode: MeasurementMode;
  areaM2Input: number;
  ceilingHeightMInput: number;
  lengthMInput: number;
  widthMInput: number;
  heightMInput: number;
  environment: RoomEnvironmentKind;
  opening: OpeningType;
  heatIntensity: HeatIntensity;
  peopleCount: number;
  hasHeatEquipment: boolean;
}

export interface AirflowRecommendationOption {
  entry: AirflowModelEntry;
  quantity: number;
  totalAirflowM3h: number;
  totalPowerKw: number | null;
  coveragePercent: number;
  unitPrice: number | null;
  totalEstimatedPrice: number | null;
}

export interface AirflowCalculationResult {
  areaM2: number;
  volumeM3: number;
  heightM: number;
  baseRenewalRate: number;
  effectiveRenewalRate: number;
  requiredAirflowM3h: number;
  factorsApplied: {
    openingMultiplier: number;
    heatMultiplier: number;
    ceilingFactor: number;
    occupancyBoostRate: number;
    equipmentBoostRate: number;
  };
  recommended: AirflowRecommendationOption | null;
  economicalAlternative: AirflowRecommendationOption | null;
  highPowerAlternative: AirflowRecommendationOption | null;
  explanation: string;
}

export const ENVIRONMENT_LABELS: Record<
  RoomEnvironmentKind,
  { label: string; hint: string }
> = {
  residencia: { label: 'Residência', hint: 'Salas, quartos e áreas gourmet' },
  comercio: { label: 'Comércio', hint: 'Atendimento ao público em geral' },
  loja: { label: 'Loja', hint: 'Varejo, showrooms e vitrines' },
  oficina: { label: 'Oficina', hint: 'Mecânica, marcenaria e serviços' },
  industria: { label: 'Indústria', hint: 'Linhas produtivas e máquinas' },
  galpao: { label: 'Galpão', hint: 'Depósitos, logística e estoques' },
  igreja: { label: 'Igreja', hint: 'Templos, auditórios e cultos' },
  academia: { label: 'Academia', hint: 'Treino, crossfit e esportes' },
  restaurante: { label: 'Restaurante', hint: 'Salão, cozinha e lanchonetes' },
  salao: { label: 'Salão', hint: 'Eventos, festas e beleza' },
  outro: { label: 'Outro', hint: 'Ambientes diversos sob medida' },
};

export const OPENING_LABELS: Record<
  OpeningType,
  { label: string; description: string }
> = {
  fechado: {
    label: 'Fechado',
    description: 'Paredes fechadas com janelas ou saídas de ar controladas',
  },
  semiaberto: {
    label: 'Semiaberto',
    description: 'Portões parciais, varandas ou grandes portas abertas',
  },
  aberto: {
    label: 'Aberto',
    description: 'Cobertura sem fechamento lateral ou área muito ventilada',
  },
};

export const HEAT_INTENSITY_LABELS: Record<
  HeatIntensity,
  { label: string; description: string }
> = {
  baixa: {
    label: 'Baixa',
    description: 'Ambiente sombreado, pé-direito térmico ou pouca incidência solar',
  },
  media: {
    label: 'Média',
    description: 'Calor típico comercial/residencial durante o dia',
  },
  alta: {
    label: 'Alta',
    description: 'Telhado metálico, sol direto intenso ou região muito quente',
  },
};

export const DEFAULT_AIRFLOW_PARAMETERS: AirflowTechnicalParameters = {
  environmentRates: {
    residencia: 14,
    loja: 18,
    comercio: 20,
    igreja: 22,
    salao: 24,
    galpao: 24,
    academia: 28,
    oficina: 30,
    industria: 32,
    restaurante: 34,
    outro: 22,
  },
  openingMultipliers: {
    fechado: 1.0,
    semiaberto: 1.2,
    aberto: 1.45,
  },
  heatMultipliers: {
    baixa: 0.92,
    media: 1.05,
    alta: 1.24,
  },
  highCeilingThresholdM: 4.5,
  highCeilingBoostPercent: 10,
  airflowPerPersonM3h: 95,
  heatEquipmentBoostPercent: 18,
};

function parseFirstNumberFromSpec(text: string): number | null {
  const normalized = text.replace(/\./g, '').replace(',', '.');
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parsePowerKwFromItem(item: CatalogItem): number | null {
  const spec = item.specs?.find((s) =>
    s.label.toLowerCase().includes('consumo')
  );
  if (!spec) return null;
  const normalized = spec.value.replace(',', '.');
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseAirflowFromItem(item: CatalogItem): number | null {
  const spec = item.specs?.find((s) =>
    s.label.toLowerCase().includes('vazão')
  );
  if (!spec) return null;
  return parseFirstNumberFromSpec(spec.value);
}

export function buildDefaultAirflowModels(): AirflowModelEntry[] {
  return CATALOG_ITEMS.filter(
    (item) =>
      item.categoryId === 'climatizadores-portateis' ||
      item.categoryId === 'climatizadores-industriais'
  )
    .map((item): AirflowModelEntry | null => {
      const airflowM3h = parseAirflowFromItem(item);
      if (!airflowM3h) return null;
      const isTeto = item.id.includes('teto') || item.subcategory.toLowerCase().includes('teto');
      const categoryTag: ModelCategoryTag =
        item.categoryId === 'climatizadores-portateis'
          ? 'portatil'
          : isTeto
            ? 'teto'
            : 'industrial';

      return {
        id: item.id,
        productId: item.id,
        brand: item.brand || 'Rotoplast',
        model: item.name,
        airflowM3h,
        categoryTag,
        powerKw: parsePowerKwFromItem(item),
        price: null,
        image: item.image || '/assets/rotoplast/roto-52-portatil.png',
        description: item.shortDescription,
        characteristics: item.highlights.slice(0, 4),
        active: true,
      };
    })
    .filter((entry): entry is AirflowModelEntry => entry !== null)
    .sort((a, b) => a.airflowM3h - b.airflowM3h);
}

export function sanitizeAirflowParameters(
  raw: Partial<AirflowTechnicalParameters> | undefined
): AirflowTechnicalParameters {
  const d = DEFAULT_AIRFLOW_PARAMETERS;
  if (!raw || typeof raw !== 'object') return d;

  const envRates = { ...d.environmentRates };
  if (raw.environmentRates && typeof raw.environmentRates === 'object') {
    for (const key of Object.keys(d.environmentRates) as RoomEnvironmentKind[]) {
      const v = Number(raw.environmentRates[key]);
      if (Number.isFinite(v) && v >= 5 && v <= 90) {
        envRates[key] = Number(v.toFixed(1));
      }
    }
  }

  const openingMults = { ...d.openingMultipliers };
  if (raw.openingMultipliers && typeof raw.openingMultipliers === 'object') {
    for (const key of Object.keys(d.openingMultipliers) as OpeningType[]) {
      const v = Number(raw.openingMultipliers[key]);
      if (Number.isFinite(v) && v >= 0.7 && v <= 2.5) {
        openingMults[key] = Number(v.toFixed(2));
      }
    }
  }

  const heatMults = { ...d.heatMultipliers };
  if (raw.heatMultipliers && typeof raw.heatMultipliers === 'object') {
    for (const key of Object.keys(d.heatMultipliers) as HeatIntensity[]) {
      const v = Number(raw.heatMultipliers[key]);
      if (Number.isFinite(v) && v >= 0.7 && v <= 2.5) {
        heatMults[key] = Number(v.toFixed(2));
      }
    }
  }

  const threshold = Number(raw.highCeilingThresholdM);
  const boostPct = Number(raw.highCeilingBoostPercent);
  const perPerson = Number(raw.airflowPerPersonM3h);
  const equipPct = Number(raw.heatEquipmentBoostPercent);

  return {
    environmentRates: envRates,
    openingMultipliers: openingMults,
    heatMultipliers: heatMults,
    highCeilingThresholdM:
      Number.isFinite(threshold) && threshold >= 2.5 && threshold <= 15
        ? Number(threshold.toFixed(1))
        : d.highCeilingThresholdM,
    highCeilingBoostPercent:
      Number.isFinite(boostPct) && boostPct >= 0 && boostPct <= 50
        ? Number(boostPct.toFixed(1))
        : d.highCeilingBoostPercent,
    airflowPerPersonM3h:
      Number.isFinite(perPerson) && perPerson >= 0 && perPerson <= 500
        ? Math.round(perPerson)
        : d.airflowPerPersonM3h,
    heatEquipmentBoostPercent:
      Number.isFinite(equipPct) && equipPct >= 0 && equipPct <= 80
        ? Number(equipPct.toFixed(1))
        : d.heatEquipmentBoostPercent,
  };
}

export function sanitizeAirflowModels(
  raw: unknown
): AirflowModelEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned: AirflowModelEntry[] = [];
  const seen = new Set<string>();

  for (const item of raw.slice(0, 80)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<AirflowModelEntry>;
    const id = String(obj.id || '').trim().slice(0, 80);
    const brand = String(obj.brand || '').trim().slice(0, 60);
    const model = String(obj.model || '').trim().slice(0, 120);
    const airflowM3h = Math.round(Number(obj.airflowM3h));
    if (!id || !brand || !model || !Number.isFinite(airflowM3h) || airflowM3h < 500) {
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);

    const categoryTag: ModelCategoryTag =
      obj.categoryTag === 'portatil' ||
      obj.categoryTag === 'industrial' ||
      obj.categoryTag === 'teto'
        ? obj.categoryTag
        : airflowM3h <= 30000
          ? 'portatil'
          : 'industrial';

    const powerRaw = Number(obj.powerKw);
    const priceRaw = Number(obj.price);

    cleaned.push({
      id,
      productId:
        typeof obj.productId === 'string' && obj.productId.trim()
          ? obj.productId.trim().slice(0, 80)
          : undefined,
      brand,
      model,
      airflowM3h,
      categoryTag,
      powerKw:
        Number.isFinite(powerRaw) && powerRaw > 0
          ? Number(powerRaw.toFixed(3))
          : null,
      price:
        obj.price !== null &&
        obj.price !== undefined &&
        Number.isFinite(priceRaw) &&
        priceRaw > 0
          ? Number(priceRaw.toFixed(2))
          : null,
      image:
        typeof obj.image === 'string' && obj.image.trim()
          ? obj.image.trim().slice(0, 300)
          : '/assets/rotoplast/roto-52-portatil.png',
      description: String(obj.description || '').trim().slice(0, 320),
      characteristics: Array.isArray(obj.characteristics)
        ? obj.characteristics
            .map((c) => String(c).trim().slice(0, 120))
            .filter(Boolean)
            .slice(0, 6)
        : [],
      active: obj.active !== false,
    });
  }

  return cleaned.length > 0 ? cleaned : undefined;
}

function buildOption(
  entry: AirflowModelEntry,
  quantity: number,
  requiredAirflowM3h: number,
  productOverrides?: Record<string, ProductOverride>
): AirflowRecommendationOption {
  const totalAirflowM3h = entry.airflowM3h * quantity;
  const overridePrice =
    entry.productId && productOverrides?.[entry.productId]?.price
      ? productOverrides[entry.productId]!.price!
      : null;
  const unitPrice = overridePrice ?? (entry.price ?? null);

  return {
    entry,
    quantity,
    totalAirflowM3h,
    totalPowerKw:
      entry.powerKw && entry.powerKw > 0
        ? Number((entry.powerKw * quantity).toFixed(2))
        : null,
    coveragePercent:
      requiredAirflowM3h > 0
        ? Math.round((totalAirflowM3h / requiredAirflowM3h) * 100)
        : 100,
    unitPrice,
    totalEstimatedPrice:
      unitPrice !== null ? Number((unitPrice * quantity).toFixed(2)) : null,
  };
}

export function formatM3h(value: number): string {
  return `${Math.round(value).toLocaleString('pt-BR')} m³/h`;
}

export function formatNumberBR(value: number, decimals = 1): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function calculateAirflowRecommendation(
  input: AirflowCalculationInput,
  models: AirflowModelEntry[],
  params: AirflowTechnicalParameters,
  productOverrides?: Record<string, ProductOverride>
): AirflowCalculationResult {
  const heightM =
    input.measurementMode === 'dimensions'
      ? Math.max(0, input.heightMInput)
      : Math.max(0, input.ceilingHeightMInput);

  const areaM2 =
    input.measurementMode === 'dimensions'
      ? Math.max(0, input.lengthMInput) * Math.max(0, input.widthMInput)
      : Math.max(0, input.areaM2Input);

  const volumeM3 = areaM2 * heightM;

  const baseRenewalRate =
    params.environmentRates[input.environment] ??
    DEFAULT_AIRFLOW_PARAMETERS.environmentRates.outro;
  const openingMultiplier = params.openingMultipliers[input.opening] ?? 1.0;
  const heatMultiplier = params.heatMultipliers[input.heatIntensity] ?? 1.0;

  let ceilingFactor = 1.0;
  if (heightM > params.highCeilingThresholdM) {
    const excessRatio = Math.min(
      1.6,
      (heightM - params.highCeilingThresholdM) / params.highCeilingThresholdM
    );
    ceilingFactor = Number(
      (1 + (params.highCeilingBoostPercent / 100) * (0.6 + excessRatio * 0.4)).toFixed(3)
    );
  } else if (heightM > 0 && heightM <= 2.6) {
    ceilingFactor = 0.96;
  }

  const safePeople = Math.max(0, Math.round(input.peopleCount || 0));
  const occupancyBoostRate =
    volumeM3 > 0 && safePeople > 0
      ? Number(((safePeople * params.airflowPerPersonM3h) / volumeM3).toFixed(2))
      : 0;

  const rateAfterCondition =
    baseRenewalRate * openingMultiplier * heatMultiplier * ceilingFactor;

  const equipmentBoostRate = input.hasHeatEquipment
    ? Number((rateAfterCondition * (params.heatEquipmentBoostPercent / 100)).toFixed(2))
    : 0;

  const effectiveRenewalRate = Number(
    Math.max(8, rateAfterCondition + occupancyBoostRate + equipmentBoostRate).toFixed(1)
  );

  const requiredAirflowM3h =
    volumeM3 > 0 ? Math.round(volumeM3 * effectiveRenewalRate) : 0;

  const activeModels = models
    .filter((m) => m.active && m.airflowM3h > 0)
    .slice()
    .sort((a, b) => a.airflowM3h - b.airflowM3h);

  if (requiredAirflowM3h <= 0 || activeModels.length === 0) {
    return {
      areaM2,
      volumeM3,
      heightM,
      baseRenewalRate,
      effectiveRenewalRate,
      requiredAirflowM3h: 0,
      factorsApplied: {
        openingMultiplier,
        heatMultiplier,
        ceilingFactor,
        occupancyBoostRate,
        equipmentBoostRate,
      },
      recommended: null,
      economicalAlternative: null,
      highPowerAlternative: null,
      explanation:
        'Preencha as medidas ou a metragem do ambiente para calcular a vazão ideal.',
    };
  }

  const prefersPortableFirst =
    (input.environment === 'residencia' ||
      input.environment === 'loja' ||
      input.environment === 'salao') &&
    areaM2 <= 85 &&
    heightM <= 4.2 &&
    requiredAirflowM3h <= 30000;

  const prefersIndustrialOrWall =
    input.environment === 'industria' ||
    input.environment === 'galpao' ||
    heightM >= 4.5 ||
    areaM2 >= 140;

  interface CandidateScore {
    entry: AirflowModelEntry;
    quantity: number;
    totalAirflow: number;
    overshootRatio: number;
    score: number;
  }

  const candidates: CandidateScore[] = [];

  for (const entry of activeModels) {
    for (let qty = 1; qty <= 12; qty += 1) {
      const totalAirflow = entry.airflowM3h * qty;
      if (totalAirflow < requiredAirflowM3h * 0.96) continue;

      const overshootRatio = (totalAirflow - requiredAirflowM3h) / requiredAirflowM3h;
      if (qty > 1 && overshootRatio > 0.65) continue;
      if (qty === 1 && overshootRatio > 1.35 && activeModels.some((m) => m.airflowM3h >= requiredAirflowM3h && m.airflowM3h < entry.airflowM3h)) {
        continue;
      }

      let score = overshootRatio * 100;

      // Prefer 1–4 units for simplicity unless the environment is huge
      if (qty === 1) score -= 12;
      else if (qty === 2 && areaM2 > 140) score -= 8;
      else score += (qty - 1) * 14;

      if (prefersPortableFirst) {
        score += entry.categoryTag === 'portatil' ? -18 : 22;
      } else if (prefersIndustrialOrWall) {
        score += entry.categoryTag === 'portatil' ? 20 : -10;
      }

      // Slight bonus for reasonable 5%-18% reserve margin
      if (overshootRatio >= 0.04 && overshootRatio <= 0.2) {
        score -= 8;
      }

      candidates.push({
        entry,
        quantity: qty,
        totalAirflow,
        overshootRatio,
        score,
      });
      break; // first qty that covers requiredAirflow for this model is tightest match
    }
  }

  // Fallback if demand exceeds 12 units of the largest model
  if (candidates.length === 0) {
    const largest = activeModels[activeModels.length - 1];
    const qty = Math.max(1, Math.ceil(requiredAirflowM3h / largest.airflowM3h));
    candidates.push({
      entry: largest,
      quantity: qty,
      totalAirflow: largest.airflowM3h * qty,
      overshootRatio: (largest.airflowM3h * qty - requiredAirflowM3h) / requiredAirflowM3h,
      score: 0,
    });
  }

  candidates.sort((a, b) => a.score - b.score || a.overshootRatio - b.overshootRatio);
  const best = candidates[0];
  const recommended = buildOption(
    best.entry,
    best.quantity,
    requiredAirflowM3h,
    productOverrides
  );

  // Economical alternative: distinct model achieving >= 92% of demand with lowest power or compact cost
  const economicalCandidates = activeModels
    .map((entry) => {
      const qty = Math.max(1, Math.ceil((requiredAirflowM3h * 0.92) / entry.airflowM3h));
      if (qty > 12) return null;
      const opt = buildOption(entry, qty, requiredAirflowM3h, productOverrides);
      const isSameAsPrimary =
        entry.id === recommended.entry.id && qty === recommended.quantity;
      if (isSameAsPrimary) return null;
      return opt;
    })
    .filter((o): o is AirflowRecommendationOption => o !== null)
    .sort((a, b) => {
      if (a.totalEstimatedPrice !== null && b.totalEstimatedPrice !== null) {
        return a.totalEstimatedPrice - b.totalEstimatedPrice;
      }
      const pA = a.totalPowerKw ?? a.entry.airflowM3h * 0.00004;
      const pB = b.totalPowerKw ?? b.entry.airflowM3h * 0.00004;
      if (Math.abs(pA - pB) > 0.05) return pA - pB;
      return a.totalAirflowM3h - b.totalAirflowM3h;
    });

  const economicalAlternative = economicalCandidates[0] ?? null;

  // High-power alternative: distinct model providing >= 15% extra airflow reserve or fewer units with higher capacity
  const highPowerCandidates = activeModels
    .map((entry) => {
      const qty = Math.max(
        1,
        Math.ceil((recommended.totalAirflowM3h * 1.12) / entry.airflowM3h)
      );
      if (qty > recommended.quantity || qty > 8) return null;
      const opt = buildOption(entry, qty, requiredAirflowM3h, productOverrides);
      if (opt.entry.id === recommended.entry.id && opt.quantity === recommended.quantity) {
        return null;
      }
      if (economicalAlternative && opt.entry.id === economicalAlternative.entry.id) {
        return null;
      }
      if (opt.totalAirflowM3h <= recommended.totalAirflowM3h * 1.05) return null;
      return opt;
    })
    .filter((o): o is AirflowRecommendationOption => o !== null)
    .sort((a, b) => a.totalAirflowM3h - b.totalAirflowM3h);

  const highPowerAlternative = highPowerCandidates[0] ?? null;

  // Simple, consultative human explanation
  const envLabel = ENVIRONMENT_LABELS[input.environment].label.toLowerCase();
  const openingLabel = OPENING_LABELS[input.opening].label.toLowerCase();
  const heatLabel = HEAT_INTENSITY_LABELS[input.heatIntensity].label.toLowerCase();
  const qtyText =
    recommended.quantity === 1
      ? '1 unidade'
      : `${recommended.quantity} unidades`;

  const reasons: string[] = [
    `Para ${areaM2.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m² (${Math.round(volumeM3).toLocaleString('pt-BR')} m³) em ${envLabel} com espaço ${openingLabel} e calor ${heatLabel}`,
  ];
  if (safePeople > 0) {
    reasons.push(`considerando cerca de ${safePeople} pessoa(s) no local`);
  }
  if (input.hasHeatEquipment) {
    reasons.push('além da carga térmica de máquinas/equipamentos');
  }
  const explanation = `${reasons.join(', ')}, aplicamos uma taxa de ${formatNumberBR(effectiveRenewalRate, 1)} renovações de ar por hora. O conjunto indicado (${qtyText} do ${recommended.entry.brand} ${recommended.entry.model}) entrega ${formatM3h(recommended.totalAirflowM3h)}, atendendo ${recommended.coveragePercent}% da necessidade estimada com conforto térmico estável.`;

  return {
    areaM2,
    volumeM3,
    heightM,
    baseRenewalRate,
    effectiveRenewalRate,
    requiredAirflowM3h,
    factorsApplied: {
      openingMultiplier,
      heatMultiplier,
      ceilingFactor,
      occupancyBoostRate,
      equipmentBoostRate,
    },
    recommended,
    economicalAlternative,
    highPowerAlternative,
    explanation,
  };
}

export function buildWhatsAppAirflowQuoteMessage(params: {
  input: AirflowCalculationInput;
  result: AirflowCalculationResult;
  selectedOption?: AirflowRecommendationOption | null;
}): string {
  const { input, result } = params;
  const chosen = params.selectedOption ?? result.recommended;
  const envName = ENVIRONMENT_LABELS[input.environment].label;
  const openingName = OPENING_LABELS[input.opening].label;
  const heatName = HEAT_INTENSITY_LABELS[input.heatIntensity].label;

  const lines: string[] = [
    'Olá! Fiz o dimensionamento na Calculadora Inteligente da ClimaSolar e gostaria de solicitar um orçamento.',
    '',
    'DADOS DO AMBIENTE:',
  ];

  if (input.measurementMode === 'dimensions') {
    lines.push(
      `• Medidas: ${formatNumberBR(input.lengthMInput, 2)} m (C) × ${formatNumberBR(input.widthMInput, 2)} m (L) × ${formatNumberBR(input.heightMInput, 2)} m (A)`
    );
  } else {
    lines.push(`• Área informada: ${formatNumberBR(result.areaM2, 1)} m² (pé-direito ${formatNumberBR(result.heightM, 1)} m)`);
  }

  lines.push(`• Área total: ${formatNumberBR(result.areaM2, 1)} m²`);
  lines.push(`• Volume total: ${formatNumberBR(result.volumeM3, 1)} m³`);
  lines.push(`• Tipo de ambiente: ${envName} (${openingName})`);
  lines.push(`• Intensidade de calor: ${heatName}`);
  lines.push(`• Pessoas no local: ${Math.max(0, Math.round(input.peopleCount || 0))}`);
  lines.push(
    `• Máquinas/equipamentos que geram calor: ${input.hasHeatEquipment ? 'Sim' : 'Não'}`
  );
  lines.push('');
  lines.push('RESULTADO DO DIMENSIONAMENTO:');
  lines.push(`• Taxa aplicada: ${formatNumberBR(result.effectiveRenewalRate, 1)} renovações/hora`);
  lines.push(`• Vazão necessária estimada: ${formatM3h(result.requiredAirflowM3h)}`);

  if (chosen) {
    lines.push(`• Modelo recomendado: ${chosen.entry.brand} ${chosen.entry.model} (${formatM3h(chosen.entry.airflowM3h)}/un.)`);
    lines.push(
      `• Quantidade indicada: ${chosen.quantity} ${chosen.quantity === 1 ? 'equipamento' : 'equipamentos'} (total ${formatM3h(chosen.totalAirflowM3h)})`
    );
    if (chosen.unitPrice !== null) {
      lines.push(`• Valor unitário anunciado: ${formatBRL(chosen.unitPrice)}`);
    }
  }

  lines.push('');
  lines.push('Poderia confirmar a melhor condição e disponibilidade para o meu projeto?');
  return lines.join('\n');
}
