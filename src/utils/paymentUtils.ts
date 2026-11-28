export type PaymentMethodId = 'pix' | 'card' | 'boleto';
export type PaymentProviderId = 'pix_direto' | 'mercado_pago' | 'asaas';
export type OrderStatusId =
  | 'aguardando_pagamento'
  | 'aguardando_cotacao'
  | 'pago'
  | 'em_separacao'
  | 'enviado'
  | 'cancelado';

export interface PaymentConfigPublic {
  paymentProvider: PaymentProviderId;
  enabledMethods: {
    pix: boolean;
    card: boolean;
    boleto: boolean;
  };
  pixKey: string;
  pixBeneficiary: string;
  pixCity: string;
  pixDiscountPercent: number;
  maxInstallments: number;
}

export const DEFAULT_PAYMENT_CONFIG: PaymentConfigPublic = {
  paymentProvider: 'pix_direto',
  enabledMethods: {
    pix: true,
    card: true,
    boleto: true,
  },
  pixKey: '',
  pixBeneficiary: 'CLIMA SOLAR CLIMATIZADORES',
  pixCity: 'TANGARA DA SERRA',
  pixDiscountPercent: 0,
  maxInstallments: 6,
};

export const PAYMENT_METHOD_LABELS: Record<
  PaymentMethodId,
  { title: string; subtitle: string }
> = {
  pix: {
    title: 'Pix',
    subtitle: 'QR Code e Copia e Cola com confirmação rápida',
  },
  card: {
    title: 'Cartão de Crédito / Débito',
    subtitle: 'Parcelamento seguro sem expor dados do cartão no site',
  },
  boleto: {
    title: 'Boleto Bancário',
    subtitle: 'Boleto registrado para pagamento em bancos e lotéricas',
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatusId,
  { label: string; className: string }
> = {
  aguardando_pagamento: {
    label: 'Aguardando pagamento',
    className: 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]',
  },
  aguardando_cotacao: {
    label: 'Aguardando confirmação de valor/frete',
    className: 'bg-[#EEF4FC] text-[#1A4BB8] border-[#BFDBFE]',
  },
  pago: {
    label: 'Pagamento confirmado',
    className: 'bg-[#ECFDF5] text-[#065F46] border-[#86EFAC]',
  },
  em_separacao: {
    label: 'Em separação',
    className: 'bg-[#EEF4FC] text-[#0B1F42] border-[#93C5FD]',
  },
  enviado: {
    label: 'Enviado',
    className: 'bg-[#ECFDF5] text-[#065F46] border-[#86EFAC]',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

export function validateCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits)) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * (10 - i);
  }
  let mod = (sum * 10) % 11;
  if (mod === 10) mod = 0;
  if (mod !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(digits[i]) * (11 - i);
  }
  mod = (sum * 10) % 11;
  if (mod === 10) mod = 0;
  return mod === Number(digits[10]);
}

export function validateCnpj(digits: string): boolean {
  if (!/^\d{14}$/.test(digits)) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;

  const calcDigit = (base: string, weights: number[]) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i += 1) {
      sum += Number(base[i]) * weights[i];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };

  const d1 = calcDigit(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(digits[12])) return false;
  const d2 = calcDigit(digits, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(digits[13]);
}

export function validateCpfOrCnpj(raw: string): {
  valid: boolean;
  digits: string;
  type: 'CPF' | 'CNPJ' | null;
} {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11) {
    return { valid: validateCpf(digits), digits, type: 'CPF' };
  }
  if (digits.length === 14) {
    return { valid: validateCnpj(digits), digits, type: 'CNPJ' };
  }
  return { valid: false, digits, type: null };
}

export function formatCpfOrCnpj(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 14);
  if (d.length <= 11) {
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
    if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }
  if (d.length <= 12) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  }
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export function formatPhoneBr(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function safeExternalHttpsUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatTlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function sanitizePixText(input: string, maxLen: number): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .,-]/g, '')
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Generates a standard BACEN EMVCo BR Code (Pix Copia e Cola) payload with CRC16-CCITT.
 */
export function generatePixBrCode(params: {
  pixKey: string;
  beneficiaryName: string;
  city: string;
  amount: number;
  txid: string;
}): string {
  const cleanKey = params.pixKey.trim().slice(0, 77);
  if (!cleanKey) return '';

  const merchantName =
    sanitizePixText(params.beneficiaryName || 'CLIMA SOLAR', 25) || 'CLIMA SOLAR';
  const merchantCity =
    sanitizePixText(params.city || 'TANGARA DA SERRA', 15) || 'TANGARA';
  const cleanTxid =
    params.txid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || 'CLIMASOLAR';

  const gui = formatTlv('00', 'br.gov.bcb.pix');
  const keyField = formatTlv('01', cleanKey);
  const merchantAccountInfo = formatTlv('26', `${gui}${keyField}`);

  const amountStr =
    Number.isFinite(params.amount) && params.amount > 0
      ? params.amount.toFixed(2)
      : '';

  const parts: string[] = [
    formatTlv('00', '01'),
    merchantAccountInfo,
    formatTlv('52', '0000'),
    formatTlv('53', '986'),
  ];

  if (amountStr) {
    parts.push(formatTlv('54', amountStr));
  }

  parts.push(formatTlv('58', 'BR'));
  parts.push(formatTlv('59', merchantName));
  parts.push(formatTlv('60', merchantCity));
  parts.push(formatTlv('62', formatTlv('05', cleanTxid)));

  const unsigned = `${parts.join('')}6304`;
  const crc = crc16Ccitt(unsigned);
  return `${unsigned}${crc}`;
}
