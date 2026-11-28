import { type CatalogItem, COMPANY_INFO } from '../data/catalog.ts';

export interface ProductDimensionsCm {
  heightCm: number;
  widthCm: number;
  lengthCm: number;
}

export interface ProductOverride {
  price?: number | null;
  code?: string;
  weightKg?: number | null;
  heightCm?: number | null;
  widthCm?: number | null;
  lengthCm?: number | null;
}

export interface ResolvedProductLogistics {
  code: string | null;
  price: number | null;
  weightKg: number | null;
  dimensionsCm: ProductDimensionsCm | null;
  hasCompleteLogistics: boolean;
  logisticsSource: 'catalog' | 'admin' | 'none';
}

export interface ShippingQuoteOption {
  id: string;
  carrier: string;
  service: string;
  price: number;
  deliveryDays: number | null;
  isCheapest?: boolean;
  provider?: string;
}

function parseNumberPtBr(raw: string): number | null {
  const cleaned = raw.trim().replace(/\./g, '').replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function parseCodeFromText(text?: string): string | null {
  if (!text) return null;
  const match = text.match(/C[oó]d\.?\s*[:#-]?\s*([A-Za-z0-9.-]+)/i);
  return match ? match[1] : null;
}

function parseDimensionsFromSpecs(item: CatalogItem): ProductDimensionsCm | null {
  if (!item.specs) return null;

  for (const spec of item.specs) {
    const label = spec.label.toLowerCase();
    if (
      label.includes('dimensão externa') ||
      label.includes('medidas (a x l x e)')
    ) {
      const mMatch = spec.value.match(
        /(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/i
      );
      if (mMatch) {
        const a = parseNumberPtBr(mMatch[1]);
        const b = parseNumberPtBr(mMatch[2]);
        const c = parseNumberPtBr(mMatch[3]);
        const unit = mMatch[4].toLowerCase();
        if (a && b && c) {
          const factor = unit === 'mm' ? 0.1 : unit === 'm' ? 100 : 1;
          return {
            heightCm: Number((a * factor).toFixed(1)),
            widthCm: Number((b * factor).toFixed(1)),
            lengthCm: Number((c * factor).toFixed(1)),
          };
        }
      }
    }
  }

  return null;
}

function parseWeightFromSpecs(item: CatalogItem): number | null {
  if (!item.specs) return null;
  for (const spec of item.specs) {
    if (spec.label.toLowerCase().includes('peso')) {
      const match = spec.value.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
      if (match) {
        return parseNumberPtBr(match[1]);
      }
    }
  }
  return null;
}

export function resolveProductLogistics(
  item: CatalogItem,
  override?: ProductOverride
): ResolvedProductLogistics {
  const catalogCode = parseCodeFromText(item.model) || parseCodeFromText(item.name);
  const catalogWeight = parseWeightFromSpecs(item);
  const catalogDims = parseDimensionsFromSpecs(item);

  const code =
    override?.code !== undefined && override.code.trim() !== ''
      ? override.code.trim()
      : catalogCode;

  const price =
    override?.price !== undefined &&
    override.price !== null &&
    Number.isFinite(override.price) &&
    override.price > 0
      ? override.price
      : null;

  const weightKg =
    override?.weightKg !== undefined &&
    override.weightKg !== null &&
    override.weightKg > 0
      ? override.weightKg
      : catalogWeight;

  let dimensionsCm: ProductDimensionsCm | null = catalogDims;
  if (
    override?.heightCm &&
    override?.widthCm &&
    override?.lengthCm &&
    override.heightCm > 0 &&
    override.widthCm > 0 &&
    override.lengthCm > 0
  ) {
    dimensionsCm = {
      heightCm: override.heightCm,
      widthCm: override.widthCm,
      lengthCm: override.lengthCm,
    };
  }

  const hasAdminLogistics = Boolean(
    (override?.weightKg && override.weightKg > 0) ||
      (override?.heightCm && override?.widthCm && override?.lengthCm)
  );
  const hasCatalogLogistics = Boolean(catalogWeight || catalogDims);

  return {
    code,
    price,
    weightKg,
    dimensionsCm,
    hasCompleteLogistics: Boolean(weightKg && weightKg > 0 && dimensionsCm),
    logisticsSource: hasAdminLogistics
      ? 'admin'
      : hasCatalogLogistics
        ? 'catalog'
        : 'none',
  };
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatCep(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 8);
  if (clean.length <= 5) return clean;
  return `${clean.slice(0, 5)}-${clean.slice(5)}`;
}

export function getProductSiteUrl(itemId: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/#produto/${itemId}`;
  }
  return `/#produto/${itemId}`;
}

export interface WhatsAppPurchaseInput {
  item: CatalogItem;
  logistics: ResolvedProductLogistics;
  quantity?: number;
  cep?: string;
  city?: string;
  state?: string;
  shippingOption?: {
    carrier: string;
    service: string;
    price: number;
    deliveryDays?: number | null;
  } | null;
  productUrl?: string;
}

export function buildWhatsAppPurchaseMessage({
  item,
  logistics,
  quantity = 1,
  cep,
  city,
  state,
  shippingOption,
  productUrl,
}: WhatsAppPurchaseInput): string {
  const safeQty = Math.max(1, Math.min(999, Math.floor(quantity)));
  const priceLabel =
    logistics.price !== null
      ? formatBRL(logistics.price)
      : 'Sob consulta com a equipe';

  const lines: string[] = [
    'Olá! Tenho interesse em comprar este item na Clima Solar:',
    '',
    `• Produto / Peça: ${item.name}`,
  ];

  if (item.model) {
    lines.push(`• Modelo / Referência: ${item.model}`);
  }
  if (logistics.code) {
    lines.push(`• Código: ${logistics.code}`);
  }

  lines.push(`• Quantidade desejada: ${safeQty}`);
  lines.push(`• Preço anunciado: ${priceLabel}`);

  const cleanCep = cep ? cep.replace(/\D/g, '') : '';
  if (cleanCep.length === 8) {
    lines.push(`• CEP de entrega: ${formatCep(cleanCep)}`);
  }
  if (city || state) {
    lines.push(
      `• Cidade / UF: ${[city, state].filter(Boolean).join(' – ')}`
    );
  }
  if (shippingOption) {
    const prazo =
      shippingOption.deliveryDays && shippingOption.deliveryDays > 0
        ? ` (prazo estimado: ${shippingOption.deliveryDays} dia(s) útil(eis))`
        : '';
    lines.push(
      `• Frete estimado: ${shippingOption.carrier} ${shippingOption.service} – ${formatBRL(shippingOption.price)}${prazo}`
    );
    if (logistics.price !== null) {
      lines.push(
        `• Total estimado: ${formatBRL(logistics.price * safeQty + shippingOption.price)}`
      );
    }
  } else if (cleanCep.length === 8) {
    lines.push('• Frete estimado: A consultar com a equipe pelo WhatsApp');
  }

  lines.push(`• Link no site: ${productUrl || getProductSiteUrl(item.id)}`);
  lines.push('');
  lines.push('Gostaria de confirmar disponibilidade e finalizar meu pedido.');

  return lines.join('\n');
}

export function buildWhatsAppDirectUrl(
  message: string,
  whatsappNumber?: string
): string {
  const digits = (whatsappNumber || COMPANY_INFO.whatsappNumber).replace(/\D/g, '');
  const safeDigits = digits.length >= 10 ? digits : COMPANY_INFO.whatsappNumber;
  return `https://wa.me/${safeDigits}?text=${encodeURIComponent(message)}`;
}
