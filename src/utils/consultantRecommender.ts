import { CATALOG_ITEMS, type CatalogItem, type CategoryId } from '../data/catalog';
import {
  calculateAirflowRecommendation,
  ENVIRONMENT_LABELS,
  formatM3h,
  formatNumberBR,
  HEAT_INTENSITY_LABELS,
  OPENING_LABELS,
  type AirflowCalculationInput,
  type AirflowCalculationResult,
  type AirflowModelEntry,
  type AirflowRecommendationOption,
  type AirflowTechnicalParameters,
} from './airflowCalculator';
import { formatBRL, type ProductOverride } from './productLogistics';

export type ConsultantPathId =
  | 'buy_cooler'
  | 'buy_parts'
  | 'maintenance'
  | 'event_rental'
  | 'company_solutions';

export type PartCategoryChoiceId =
  | 'placas-evaporativas'
  | 'motores'
  | 'bombas'
  | 'helices'
  | 'eletrica'
  | 'filtros-colmeias'
  | 'acessorios-manutencao';

export type MaintenanceServiceType =
  | 'limpeza'
  | 'manutencao'
  | 'troca_pecas';

export interface PartsConsultationInput {
  brand: string;
  model: string;
  partCategory: PartCategoryChoiceId;
  hasPhoto: boolean;
}

export interface PartsRecommendationResult {
  items: CatalogItem[];
  uncertaintyAdvisory: string;
  needsCompatibilityCheck: boolean;
}

export interface MaintenanceConsultationInput {
  brand: string;
  model: string;
  defect: string;
  city: string;
  serviceType: MaintenanceServiceType;
}

export interface EventRentalInput {
  eventType: string;
  opening: 'fechado' | 'semiaberto' | 'aberto';
  areaM2: number;
  guestsCount: number;
  eventDate: string;
  city: string;
}

export const CONSULTANT_PATH_OPTIONS: Array<{
  id: ConsultantPathId;
  title: string;
  description: string;
}> = [
  {
    id: 'buy_cooler',
    title: 'Comprar um climatizador novo.',
    description: 'Receba indicação exata de modelo, vazão e quantidade para o seu ambiente.',
  },
  {
    id: 'buy_parts',
    title: 'Comprar peças e acessórios.',
    description: 'Placas evaporativas, motores, bombas, hélices, controles e colmeias.',
  },
  {
    id: 'maintenance',
    title: 'Solicitar manutenção ou assistência técnica.',
    description: 'Limpeza, revisão preventiva, troca de peças ou diagnóstico de defeito.',
  },
  {
    id: 'event_rental',
    title: 'Alugar climatizadores para eventos.',
    description: 'Festas, feiras, tendas e eventos com climatização portátil sob medida.',
  },
  {
    id: 'company_solutions',
    title: 'Conhecer soluções para minha empresa.',
    description: 'Projetos comerciais, galpões, indústrias, oficinas, lojas e restaurantes.',
  },
];

export const PART_CATEGORY_OPTIONS: Array<{
  id: PartCategoryChoiceId;
  label: string;
  hint: string;
}> = [
  {
    id: 'placas-evaporativas',
    label: 'Placas Evaporativas',
    hint: 'Colmeias Evapor Clima 10 cm, 15 cm ou 20 cm',
  },
  {
    id: 'motores',
    label: 'Motores',
    hint: 'Linha portátil, motores industriais S9 e swing',
  },
  {
    id: 'bombas',
    label: "Bombas d'Água",
    hint: 'Submersas 2.500 a 5.000 L/h e compactas',
  },
  {
    id: 'helices',
    label: 'Hélices e Ventiladores',
    hint: 'Hélices axiais, industriais e conjuntos',
  },
  {
    id: 'eletrica',
    label: 'Controles, Placas e Elétrica',
    hint: 'Controles, inversores, quadros Touch e sensores',
  },
  {
    id: 'filtros-colmeias',
    label: 'Filtros, Colmeias e Boias',
    hint: 'Telas filtrantes, boias, drenos e sob medida',
  },
  {
    id: 'acessorios-manutencao',
    label: 'Acessórios e Manutenção',
    hint: 'Rodízios, aletas, suportes e higienização',
  },
];

export const MAINTENANCE_SERVICE_LABELS: Record<MaintenanceServiceType, string> = {
  limpeza: 'Limpeza e higienização',
  manutencao: 'Manutenção e revisão técnica',
  troca_pecas: 'Troca de peças com defeito',
};

const PARTS_CATEGORY_SET = new Set<CategoryId>([
  'placas-evaporativas',
  'motores',
  'bombas',
  'helices',
  'eletrica',
  'filtros-colmeias',
  'acessorios-manutencao',
]);

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Recommends up to 3 compatible real parts from CATALOG_ITEMS based on
 * brand, model keywords, and requested part category.
 */
export function recommendPartsFromCatalog(
  input: PartsConsultationInput
): PartsRecommendationResult {
  const categoryItems = CATALOG_ITEMS.filter(
    (item) =>
      PARTS_CATEGORY_SET.has(item.categoryId) &&
      item.categoryId === input.partCategory
  );

  const normalizedBrand = normalizeSearchText(input.brand);
  const normalizedModel = normalizeSearchText(input.model);
  const modelTokens = normalizedModel
    .split(/[\s,/x×-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const isUnknownBrand =
    !normalizedBrand ||
    normalizedBrand.includes('nao sei') ||
    normalizedBrand.includes('outra');

  const scored = categoryItems.map((item, idx) => {
    const haystack = normalizeSearchText(
      [
        item.name,
        item.brand ?? '',
        item.model ?? '',
        item.subcategory,
        item.shortDescription,
        item.detailedDescription,
        item.applicationHint,
        ...(item.specs?.map((s) => `${s.label} ${s.value}`) ?? []),
      ].join(' ')
    );

    let score = 0;

    if (!isUnknownBrand && haystack.includes(normalizedBrand)) {
      score += 25;
    }

    for (const token of modelTokens) {
      if (haystack.includes(token)) {
        score += 18;
      }
    }

    // Boost industrial S9 motors when user mentions industrial/S9/CV
    if (
      input.partCategory === 'motores' &&
      (normalizedModel.includes('s9') ||
        normalizedModel.includes('industrial') ||
        normalizedModel.includes('cv')) &&
      item.id.includes('s9')
    ) {
      score += 20;
    }

    // Boost portable parts when user mentions portable model numbers
    if (
      /38|42|44|46|47|49|52|55|59|portatil/.test(normalizedModel) &&
      haystack.includes('portatil')
    ) {
      score += 22;
    }

    // Prefer "available" items on tie while keeping deterministic catalog order
    if (item.availability === 'available') {
      score += 4;
    }

    return { item, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const topItems = scored.slice(0, 3).map((entry) => entry.item);

  const hasExactMatch = scored.some((s) => s.score >= 18);
  const needsCompatibilityCheck =
    input.hasPhoto || isUnknownBrand || !normalizedModel || !hasExactMatch;

  let uncertaintyAdvisory =
    'Antes de fechar o pedido, nossa equipe confirma medidas exatas, furação e voltagem (127V / 220V / 380V) pelo WhatsApp.';
  if (input.hasPhoto) {
    uncertaintyAdvisory =
      'Como você possui foto da peça ou do equipamento, recomendamos enviá-la assim que abrir o WhatsApp para confirmarmos a compatibilidade exata antes da compra.';
  } else if (isUnknownBrand || !hasExactMatch) {
    uncertaintyAdvisory =
      'Para evitar compra de peça incompatível, vale enviar uma foto da etiqueta do climatizador ou medir a peça antiga junto com nossa equipe no WhatsApp.';
  }

  return {
    items: topItems,
    uncertaintyAdvisory,
    needsCompatibilityCheck,
  };
}

/**
 * Computes cooler recommendations for Event Rental by delegating strictly
 * to the existing airflowCalculator engine using portable models.
 */
export function calculateEventRentalRecommendation(
  eventInput: EventRentalInput,
  allModels: AirflowModelEntry[],
  params: AirflowTechnicalParameters,
  productOverrides?: Record<string, ProductOverride>
): {
  calcInput: AirflowCalculationInput;
  result: AirflowCalculationResult;
} {
  const effectiveAreaM2 =
    eventInput.areaM2 > 0
      ? eventInput.areaM2
      : Math.max(25, Math.round(Math.max(10, eventInput.guestsCount) * 1.1));

  const calcInput: AirflowCalculationInput = {
    measurementMode: 'area',
    areaM2Input: effectiveAreaM2,
    ceilingHeightMInput: eventInput.opening === 'aberto' ? 3.5 : 3.2,
    lengthMInput: 0,
    widthMInput: 0,
    heightMInput: 3.2,
    environment: 'salao',
    opening: eventInput.opening,
    heatIntensity: eventInput.opening === 'aberto' ? 'alta' : 'media',
    peopleCount: Math.max(0, Math.round(eventInput.guestsCount || 0)),
    hasHeatEquipment: false,
  };

  const portableModels = allModels.filter(
    (m) => m.active && m.categoryTag === 'portatil'
  );
  const modelPool = portableModels.length > 0 ? portableModels : allModels;

  const result = calculateAirflowRecommendation(
    calcInput,
    modelPool,
    params,
    productOverrides
  );

  return { calcInput, result };
}

export function getCatalogItemForAirflowOption(
  option: AirflowRecommendationOption | null
): CatalogItem | null {
  if (!option) return null;
  if (option.entry.productId) {
    const exact = CATALOG_ITEMS.find((p) => p.id === option.entry.productId);
    if (exact) return exact;
  }
  return (
    CATALOG_ITEMS.find(
      (p) =>
        p.name.toLowerCase() === option.entry.model.toLowerCase() ||
        p.model?.toLowerCase() === option.entry.model.toLowerCase()
    ) ?? null
  );
}

/**
 * Builds the pre-filled WhatsApp quote message for every Consultor Inteligente
 * ClimaSolar journey. Intentionally excludes CEP, freight, and delivery estimates.
 */
export function buildConsultantWhatsAppMessage(payload: {
  path: ConsultantPathId;
  cooler?: {
    input: AirflowCalculationInput;
    result: AirflowCalculationResult;
    selectedOption: AirflowRecommendationOption | null;
    businessSegment?: string;
    heatEquipmentNotes?: string;
  };
  parts?: {
    input: PartsConsultationInput;
    recommendedItems: CatalogItem[];
    selectedQuantities: Record<string, number>;
    productOverrides?: Record<string, ProductOverride>;
  };
  maintenance?: MaintenanceConsultationInput;
  event?: {
    input: EventRentalInput;
    result: AirflowCalculationResult;
    selectedOption: AirflowRecommendationOption | null;
  };
}): string {
  const lines: string[] = [
    'Olá! Concluí meu atendimento no Consultor Inteligente ClimaSolar e gostaria de solicitar um orçamento.',
    '',
  ];

  if (
    (payload.path === 'buy_cooler' || payload.path === 'company_solutions') &&
    payload.cooler
  ) {
    const { input, result, selectedOption, businessSegment, heatEquipmentNotes } =
      payload.cooler;
    const chosen = selectedOption ?? result.recommended;

    lines.push(
      `NECESSIDADE: ${
        payload.path === 'company_solutions'
          ? 'Soluções de climatização para empresa'
          : 'Compra de climatizador novo'
      }`
    );
    if (businessSegment) {
      lines.push(`• Segmento da empresa: ${businessSegment}`);
    }
    lines.push(
      `• Ambiente: ${ENVIRONMENT_LABELS[input.environment].label} (${OPENING_LABELS[input.opening].label})`
    );
    if (input.measurementMode === 'dimensions') {
      lines.push(
        `• Dimensões informadas: ${formatNumberBR(input.lengthMInput, 2)} m (C) × ${formatNumberBR(input.widthMInput, 2)} m (L) × ${formatNumberBR(input.heightMInput, 2)} m (A)`
      );
    } else {
      lines.push(
        `• Metragem informada: ${formatNumberBR(result.areaM2, 1)} m² (pé-direito ${formatNumberBR(result.heightM, 1)} m)`
      );
    }
    lines.push(`• Área total: ${formatNumberBR(result.areaM2, 1)} m² | Volume: ${formatNumberBR(result.volumeM3, 1)} m³`);
    lines.push(`• Calor no ambiente: ${HEAT_INTENSITY_LABELS[input.heatIntensity].label}`);
    lines.push(`• Pessoas no local: ${Math.max(0, Math.round(input.peopleCount || 0))}`);
    lines.push(
      `• Máquinas que geram calor: ${
        input.hasHeatEquipment
          ? `Sim${heatEquipmentNotes?.trim() ? ` (${heatEquipmentNotes.trim()})` : ''}`
          : 'Não'
      }`
    );
    lines.push('');
    lines.push('DIMENSIONAMENTO E RECOMENDAÇÃO:');
    lines.push(`• Vazão necessária estimada: ${formatM3h(result.requiredAirflowM3h)}`);
    if (chosen) {
      lines.push(
        `• Equipamento escolhido: ${chosen.entry.brand} ${chosen.entry.model} (${formatM3h(chosen.entry.airflowM3h)}/un.)`
      );
      lines.push(
        `• Quantidade sugerida: ${chosen.quantity} ${chosen.quantity === 1 ? 'unidade' : 'unidades'} (total ${formatM3h(chosen.totalAirflowM3h)})`
      );
      if (chosen.unitPrice !== null) {
        lines.push(`• Valor unitário anunciado: ${formatBRL(chosen.unitPrice)}`);
      }
    }
    lines.push('');
    lines.push('Gostaria de receber o orçamento completo e condições comerciais.');
    return lines.join('\n');
  }

  if (payload.path === 'buy_parts' && payload.parts) {
    const { input, recommendedItems, selectedQuantities, productOverrides } =
      payload.parts;
    const categoryLabel =
      PART_CATEGORY_OPTIONS.find((c) => c.id === input.partCategory)?.label ??
      'Peça de reposição';

    lines.push('NECESSIDADE: Compra de peças e acessórios');
    lines.push(`• Marca do climatizador: ${input.brand || 'Não informada'}`);
    lines.push(`• Modelo informado: ${input.model.trim() || 'Não informado'}`);
    lines.push(`• Peça procurada: ${categoryLabel}`);
    lines.push(
      `• Possui foto da peça/equipamento: ${
        input.hasPhoto ? 'Sim (vou enviar a foto aqui no WhatsApp)' : 'Não no momento'
      }`
    );

    if (recommendedItems.length > 0) {
      lines.push('');
      lines.push('ITENS SELECIONADOS NO CATÁLOGO:');
      recommendedItems.forEach((item) => {
        const qty = selectedQuantities[item.id] ?? 1;
        const price = productOverrides?.[item.id]?.price ?? null;
        const priceLabel = price ? ` · ${formatBRL(price)}/un.` : '';
        lines.push(`• ${qty}x ${item.name}${priceLabel}`);
      });
    }

    lines.push('');
    lines.push(
      'Poderiam confirmar a compatibilidade exata e me passar o orçamento?'
    );
    return lines.join('\n');
  }

  if (payload.path === 'maintenance' && payload.maintenance) {
    const m = payload.maintenance;
    lines.push('NECESSIDADE: Manutenção ou assistência técnica');
    lines.push(`• Tipo de serviço: ${MAINTENANCE_SERVICE_LABELS[m.serviceType]}`);
    lines.push(`• Marca do equipamento: ${m.brand || 'Não informada'}`);
    lines.push(`• Modelo: ${m.model.trim() || 'Não informado'}`);
    lines.push(`• Cidade: ${m.city.trim() || 'Não informada'}`);
    lines.push(`• Defeito / observação: ${m.defect.trim() || 'A detalhar'}`);
    lines.push('');
    lines.push('Gostaria de agendar atendimento e receber o orçamento do serviço.');
    return lines.join('\n');
  }

  if (payload.path === 'event_rental' && payload.event) {
    const { input, result, selectedOption } = payload.event;
    const chosen = selectedOption ?? result.recommended;

    lines.push('NECESSIDADE: Aluguel de climatizadores para eventos');
    lines.push(`• Tipo de evento: ${input.eventType || 'Evento'}`);
    lines.push(`• Espaço: ${OPENING_LABELS[input.opening].label}`);
    if (input.areaM2 > 0) {
      lines.push(`• Área aproximada: ${formatNumberBR(input.areaM2, 0)} m²`);
    }
    if (input.guestsCount > 0) {
      lines.push(`• Público estimado: ${input.guestsCount} pessoas`);
    }
    lines.push(`• Data do evento: ${input.eventDate.trim() || 'A definir'}`);
    lines.push(`• Cidade do evento: ${input.city.trim() || 'A informar'}`);
    if (chosen) {
      lines.push('');
      lines.push('REFERÊNCIA DE DIMENSIONAMENTO PARA LOCAÇÃO:');
      lines.push(`• Vazão estimada para o evento: ${formatM3h(result.requiredAirflowM3h)}`);
      lines.push(
        `• Sugestão de referência: ${chosen.quantity} ${chosen.quantity === 1 ? 'unidade' : 'unidades'} do ${chosen.entry.model} (${formatM3h(chosen.entry.airflowM3h)}/un.)`
      );
    }
    lines.push('');
    lines.push(
      'Poderiam verificar a disponibilidade para esta data e enviar o orçamento de locação?'
    );
    return lines.join('\n');
  }

  return lines.join('\n');
}
