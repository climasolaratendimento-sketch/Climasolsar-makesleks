import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
} from '@google/genai';
import { CATALOG_ITEMS, COMPANY_INFO } from './src/data/catalog.ts';
import {
  buildDefaultAirflowModels,
  calculateAirflowRecommendation,
  DEFAULT_AIRFLOW_PARAMETERS,
  type AirflowCalculationInput,
  type HeatIntensity,
  type OpeningType,
  type RoomEnvironmentKind,
} from './src/utils/airflowCalculator.ts';
import {
  resolveProductLogistics,
  type ProductOverride,
  type ResolvedProductLogistics,
  type ShippingQuoteOption,
} from './src/utils/productLogistics.ts';
import {
  DEFAULT_PAYMENT_CONFIG,
  generatePixBrCode,
  safeExternalHttpsUrl,
  validateCpfOrCnpj,
  type OrderStatusId,
  type PaymentConfigPublic,
  type PaymentMethodId,
  type PaymentProviderId,
} from './src/utils/paymentUtils.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');

export type ShippingProviderId =
  | 'none'
  | 'melhor_envio'
  | 'frenet'
  | 'correios'
  | 'custom_carriers';

export interface CustomCarrierRule {
  id: string;
  name: string;
  service: string;
  ufList: string[];
  minWeightKg: number;
  maxWeightKg: number;
  basePrice: number;
  pricePerKg: number;
  estimatedDays: number;
  active: boolean;
}

export interface PersistedStoreSettings {
  whatsappNumber: string;
  whatsappDisplay: string;
  originCep: string;
  shippingProvider: ShippingProviderId;
  customCarriers: CustomCarrierRule[];
  productOverrides: Record<string, ProductOverride>;
  paymentConfig: PaymentConfigPublic;
}

export interface PersistedOrderItem {
  productId: string;
  name: string;
  model?: string;
  code: string | null;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface OrderPaymentDetails {
  method: PaymentMethodId;
  provider: PaymentProviderId;
  installments: number;
  pixCopyPaste?: string | null;
  pixQrBase64?: string | null;
  boletoUrl?: string | null;
  boletoBarcode?: string | null;
  checkoutUrl?: string | null;
  gatewayReference?: string | null;
  gatewayNotice?: string | null;
}

export interface PersistedOrderRecord {
  orderCode: string;
  accessToken: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatusId;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    cpfCnpjMasked?: string;
    cpfCnpjLast4?: string;
    cpfCnpjDigits?: string;
    cpfCnpjType: 'CPF' | 'CNPJ';
  };
  shippingAddress: {
    cep: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  items: PersistedOrderItem[];
  pricing: {
    hasAllPrices: boolean;
    subtotal: number | null;
    pixDiscount: number;
    shippingPrice: number | null;
    shippingCarrier: string | null;
    total: number | null;
  };
  payment: OrderPaymentDetails;
  notes: string;
}

interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface CepAddressInfo {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
const REVOKED_ADMIN_JTIS = new Map<string, number>();

function getSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16
    ? envSecret
    : IN_MEMORY_SESSION_SECRET;
}

function resolveSafeDataFile(filename: string): string {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Caminho de arquivo inválido.');
  }
  return resolved;
}

function atomicWriteSecureJson(targetFile: string, data: unknown): void {
  const dir = path.dirname(targetFile);
  const tmpFile = path.join(
    dir,
    `.${path.basename(targetFile)}.${crypto.randomBytes(6).toString('hex')}.tmp`
  );
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tmpFile, targetFile);
}

function stripControlChars(input: string, preserveNewlines = false): string {
  return preserveNewlines
    ? input.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    : input.replace(/[\u0000-\u001F\u007F]/g, ' ');
}

function resolveTrustedOriginUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fallback to validated host header below
    }
  }

  const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)
    ? rawHost
    : 'localhost:3000';
  const rawProto = String(req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const safeProto = rawProto === 'http' ? 'http' : 'https';
  return `${safeProto}://${safeHost}`;
}

function formatPhoneDisplay(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  const national =
    clean.startsWith('55') && clean.length >= 12 ? clean.slice(2) : clean;
  if (national.length === 11) {
    return `(${national.slice(0, 2)}) ${national.slice(2, 7)}-${national.slice(7)}`;
  }
  if (national.length === 10) {
    return `(${national.slice(0, 2)}) ${national.slice(2, 6)}-${national.slice(6)}`;
  }
  return COMPANY_INFO.phoneDisplay;
}

function normalizeWhatsAppDigits(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

function getDefaultStoreSettings(): PersistedStoreSettings {
  const envWhatsapp = process.env.WHATSAPP_NUMBER
    ? normalizeWhatsAppDigits(process.env.WHATSAPP_NUMBER)
    : null;
  const whatsappNumber = envWhatsapp ?? COMPANY_INFO.whatsappNumber;

  const envCep = process.env.STORE_ORIGIN_CEP?.replace(/\D/g, '');
  const originCep =
    envCep && envCep.length === 8
      ? envCep
      : COMPANY_INFO.address.cep.replace(/\D/g, '');

  const envProvider = process.env.SHIPPING_PROVIDER?.trim() as
    | ShippingProviderId
    | undefined;
  const validProviders = new Set<ShippingProviderId>([
    'none',
    'melhor_envio',
    'frenet',
    'correios',
    'custom_carriers',
  ]);
  const shippingProvider: ShippingProviderId =
    envProvider && validProviders.has(envProvider) ? envProvider : 'none';

  const envPayProvider = process.env.PAYMENT_PROVIDER?.trim() as
    | PaymentProviderId
    | undefined;
  const validPayProviders = new Set<PaymentProviderId>([
    'pix_direto',
    'mercado_pago',
    'asaas',
  ]);
  const paymentProvider: PaymentProviderId =
    envPayProvider && validPayProviders.has(envPayProvider)
      ? envPayProvider
      : DEFAULT_PAYMENT_CONFIG.paymentProvider;

  return {
    whatsappNumber,
    whatsappDisplay: formatPhoneDisplay(whatsappNumber),
    originCep,
    shippingProvider,
    customCarriers: [],
    productOverrides: {},
    paymentConfig: {
      ...DEFAULT_PAYMENT_CONFIG,
      paymentProvider,
      pixKey: process.env.PIX_KEY?.trim() || '',
      pixBeneficiary:
        process.env.PIX_BENEFICIARY?.trim() ||
        DEFAULT_PAYMENT_CONFIG.pixBeneficiary,
      pixCity: process.env.PIX_CITY?.trim() || DEFAULT_PAYMENT_CONFIG.pixCity,
    },
  };
}

function sanitizePaymentConfig(
  raw: Partial<PaymentConfigPublic> | undefined,
  fallback: PaymentConfigPublic
): PaymentConfigPublic {
  if (!raw || typeof raw !== 'object') return fallback;

  const validProviders = new Set<PaymentProviderId>([
    'pix_direto',
    'mercado_pago',
    'asaas',
  ]);
  const paymentProvider =
    raw.paymentProvider && validProviders.has(raw.paymentProvider)
      ? raw.paymentProvider
      : fallback.paymentProvider;

  const enabled = {
    pix:
      raw.enabledMethods?.pix !== undefined
        ? Boolean(raw.enabledMethods.pix)
        : fallback.enabledMethods.pix,
    card:
      raw.enabledMethods?.card !== undefined
        ? Boolean(raw.enabledMethods.card)
        : fallback.enabledMethods.card,
    boleto:
      raw.enabledMethods?.boleto !== undefined
        ? Boolean(raw.enabledMethods.boleto)
        : fallback.enabledMethods.boleto,
  };
  if (!enabled.pix && !enabled.card && !enabled.boleto) {
    enabled.pix = true;
  }

  const discountRaw = Number(raw.pixDiscountPercent);
  const pixDiscountPercent = Number.isFinite(discountRaw)
    ? Math.max(0, Math.min(15, Number(discountRaw.toFixed(1))))
    : fallback.pixDiscountPercent;

  const installmentsRaw = Math.round(Number(raw.maxInstallments));
  const maxInstallments = Number.isFinite(installmentsRaw)
    ? Math.max(1, Math.min(12, installmentsRaw))
    : fallback.maxInstallments;

  return {
    paymentProvider,
    enabledMethods: enabled,
    pixKey:
      typeof raw.pixKey === 'string'
        ? raw.pixKey.trim().slice(0, 77)
        : fallback.pixKey,
    pixBeneficiary:
      typeof raw.pixBeneficiary === 'string' && raw.pixBeneficiary.trim()
        ? raw.pixBeneficiary.trim().slice(0, 25)
        : fallback.pixBeneficiary,
    pixCity:
      typeof raw.pixCity === 'string' && raw.pixCity.trim()
        ? raw.pixCity.trim().slice(0, 15)
        : fallback.pixCity,
    pixDiscountPercent,
    maxInstallments,
  };
}

function readStoreSettings(): PersistedStoreSettings {
  const defaults = getDefaultStoreSettings();
  try {
    const file = resolveSafeDataFile('store-settings.json');
    if (!fs.existsSync(file)) return defaults;
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStoreSettings>;
    const whatsappNumber =
      (parsed.whatsappNumber && normalizeWhatsAppDigits(parsed.whatsappNumber)) ||
      defaults.whatsappNumber;
    const originCepClean = parsed.originCep?.replace(/\D/g, '');
    const originCep =
      originCepClean && originCepClean.length === 8
        ? originCepClean
        : defaults.originCep;

    return {
      whatsappNumber,
      whatsappDisplay: formatPhoneDisplay(whatsappNumber),
      originCep,
      shippingProvider: parsed.shippingProvider ?? defaults.shippingProvider,
      customCarriers: Array.isArray(parsed.customCarriers)
        ? parsed.customCarriers
        : [],
      productOverrides:
        parsed.productOverrides && typeof parsed.productOverrides === 'object'
          ? parsed.productOverrides
          : {},
      paymentConfig: sanitizePaymentConfig(
        parsed.paymentConfig,
        defaults.paymentConfig
      ),
    };
  } catch {
    return defaults;
  }
}

function writeStoreSettings(next: PersistedStoreSettings): void {
  const file = resolveSafeDataFile('store-settings.json');
  atomicWriteSecureJson(file, next);
}

function readAdminAuth(): AdminAuthRecord | null {
  try {
    const file = resolveSafeDataFile('admin-auth.json');
    if (!fs.existsSync(file)) return null;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as AdminAuthRecord;
    if (
      parsed &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of REVOKED_ADMIN_JTIS.entries()) {
    if (exp <= now) {
      REVOKED_ADMIN_JTIS.delete(jti);
    }
  }
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      jti: crypto.randomBytes(12).toString('hex'),
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function decodeAndVerifyAdminToken(
  token: string
): { valid: boolean; jti?: string; exp?: number } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  if (!constantTimeEquals(sig, expectedSig)) return { valid: false };
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { role?: string; jti?: string; exp?: number };
    if (
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return { valid: false };
    }
    pruneRevokedTokens();
    if (parsed.jti && REVOKED_ADMIN_JTIS.has(parsed.jti)) {
      return { valid: false };
    }
    return { valid: true, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return { valid: false };
  }
}

function verifyAdminToken(token: string): boolean {
  return decodeAndVerifyAdminToken(token).valid;
}

function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res
      .status(401)
      .json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
    return;
  }
  next();
}

function getProviderCredentialsStatus() {
  return {
    melhor_envio: Boolean(process.env.MELHOR_ENVIO_TOKEN?.trim()),
    frenet: Boolean(process.env.FRENET_TOKEN?.trim()),
    correios: Boolean(process.env.CORREIOS_TOKEN?.trim()),
  };
}

function getPaymentCredentialsStatus() {
  return {
    mercado_pago: Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim()),
    asaas: Boolean(process.env.ASAAS_API_KEY?.trim()),
  };
}

function isPaymentGatewayActive(settings: PersistedStoreSettings): boolean {
  const creds = getPaymentCredentialsStatus();
  if (settings.paymentConfig.paymentProvider === 'mercado_pago') {
    return creds.mercado_pago;
  }
  if (settings.paymentConfig.paymentProvider === 'asaas') {
    return creds.asaas;
  }
  return Boolean(settings.paymentConfig.pixKey.trim());
}

function readOrders(): PersistedOrderRecord[] {
  try {
    const file = resolveSafeDataFile('orders.json');
    if (!fs.existsSync(file)) return [];
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(raw) ? (raw as PersistedOrderRecord[]) : [];
  } catch {
    return [];
  }
}

function writeOrders(orders: PersistedOrderRecord[]): void {
  const file = resolveSafeDataFile('orders.json');
  atomicWriteSecureJson(file, orders.slice(0, 500));
}

function maskCpfOrCnpj(digits: string): string {
  if (digits.length === 11) {
    return `***.***.***-${digits.slice(-2)}`;
  }
  if (digits.length === 14) {
    return `**.***.***/****-${digits.slice(-2)}`;
  }
  return `****${digits.slice(-4)}`;
}

function getOrderDocumentLast4(order: PersistedOrderRecord): string {
  if (order.customer.cpfCnpjLast4 && /^\d{4}$/.test(order.customer.cpfCnpjLast4)) {
    return order.customer.cpfCnpjLast4;
  }
  return (order.customer.cpfCnpjDigits ?? '').replace(/\D/g, '').slice(-4);
}

function toPublicOrderReceipt(order: PersistedOrderRecord, includeToken = false) {
  const documentMasked =
    order.customer.cpfCnpjMasked ||
    maskCpfOrCnpj(order.customer.cpfCnpjDigits ?? order.customer.cpfCnpjLast4 ?? '');

  return {
    orderCode: order.orderCode,
    ...(includeToken ? { accessToken: order.accessToken } : {}),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    status: order.status,
    customer: {
      fullName: order.customer.fullName,
      email: order.customer.email,
      phone: order.customer.phone,
      documentMasked,
    },
    shippingAddress: order.shippingAddress,
    items: order.items,
    pricing: order.pricing,
    payment: order.payment,
    notes: order.notes,
  };
}

async function processGatewayPayment(params: {
  order: PersistedOrderRecord;
  customerCpfCnpjDigits: string;
  settings: PersistedStoreSettings;
  originUrl: string;
}): Promise<OrderPaymentDetails> {
  const { order, customerCpfCnpjDigits, settings, originUrl } = params;
  const method = order.payment.method;
  const total = order.pricing.total;
  const payCfg = settings.paymentConfig;

  if (!order.pricing.hasAllPrices || total === null || total <= 0) {
    return {
      ...order.payment,
      gatewayNotice:
        'Um ou mais itens do pedido estão com preço sob consulta. Nossa equipe enviará o valor final e o link de pagamento pelo WhatsApp.',
    };
  }

  // 1. Mercado Pago Official API
  if (payCfg.paymentProvider === 'mercado_pago') {
    const mpToken = process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim();
    if (mpToken) {
      try {
        if (method === 'pix') {
          const [firstName, ...rest] = order.customer.fullName.split(' ');
          const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
            method: 'POST',
            signal: AbortSignal.timeout(10000),
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              Authorization: `Bearer ${mpToken}`,
              'X-Idempotency-Key': `${order.orderCode}-pix`,
            },
            body: JSON.stringify({
              transaction_amount: Number(total.toFixed(2)),
              description: `Pedido ${order.orderCode} - Clima Solar`,
              payment_method_id: 'pix',
              external_reference: order.orderCode,
              payer: {
                email: order.customer.email,
                first_name: firstName || 'Cliente',
                last_name: rest.join(' ') || 'Clima Solar',
                identification: {
                  type: order.customer.cpfCnpjType,
                  number: customerCpfCnpjDigits,
                },
              },
            }),
          });
          if (mpRes.ok) {
            const mpData = (await mpRes.json()) as {
              id?: number | string;
              point_of_interaction?: {
                transaction_data?: {
                  qr_code?: string;
                  qr_code_base64?: string;
                  ticket_url?: string;
                };
              };
            };
            const tx = mpData.point_of_interaction?.transaction_data;
            if (tx?.qr_code) {
              return {
                ...order.payment,
                provider: 'mercado_pago',
                pixCopyPaste: tx.qr_code,
                pixQrBase64: tx.qr_code_base64 ?? null,
                checkoutUrl: safeExternalHttpsUrl(tx.ticket_url),
                gatewayReference: mpData.id ? String(mpData.id) : null,
                gatewayNotice: 'QR Code Pix gerado com segurança via Mercado Pago.',
              };
            }
          }
        } else {
          const prefRes = await fetch(
            'https://api.mercadopago.com/checkout/preferences',
            {
              method: 'POST',
              signal: AbortSignal.timeout(10000),
              headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${mpToken}`,
              },
              body: JSON.stringify({
                external_reference: order.orderCode,
                items: [
                  {
                    id: order.orderCode,
                    title: `Pedido ${order.orderCode} - Clima Solar Climatizadores`,
                    quantity: 1,
                    currency_id: 'BRL',
                    unit_price: Number(total.toFixed(2)),
                  },
                ],
                payer: {
                  name: order.customer.fullName,
                  email: order.customer.email,
                  identification: {
                    type: order.customer.cpfCnpjType,
                    number: customerCpfCnpjDigits,
                  },
                },
                payment_methods: {
                  installments:
                    method === 'card' ? order.payment.installments : 1,
                  excluded_payment_types:
                    method === 'boleto'
                      ? [{ id: 'credit_card' }, { id: 'debit_card' }]
                      : [{ id: 'ticket' }],
                },
                back_urls: {
                  success: `${originUrl}/#pedido/${order.orderCode}`,
                  pending: `${originUrl}/#pedido/${order.orderCode}`,
                  failure: `${originUrl}/#pedido/${order.orderCode}`,
                },
                auto_return: 'approved',
              }),
            }
          );

          if (prefRes.ok) {
            const pref = (await prefRes.json()) as {
              id?: string;
              init_point?: string;
              sandbox_init_point?: string;
            };
            const rawUrl = mpToken.startsWith('TEST-')
              ? pref.sandbox_init_point || pref.init_point
              : pref.init_point;
            const checkoutUrl = safeExternalHttpsUrl(rawUrl);
            if (checkoutUrl) {
              return {
                ...order.payment,
                provider: 'mercado_pago',
                checkoutUrl,
                gatewayReference: pref.id ?? null,
                gatewayNotice:
                  method === 'card'
                    ? 'Checkout seguro do Mercado Pago pronto para pagamento com cartão.'
                    : 'Link seguro do Mercado Pago pronto para emissão do boleto.',
              };
            }
          }
        }
      } catch {
        // Falls back cleanly to direct order confirmation below
      }
    }
  }

  // 2. Asaas Official API
  if (payCfg.paymentProvider === 'asaas') {
    const asaasKey = process.env.ASAAS_API_KEY?.trim();
    if (asaasKey) {
      const asaasBase =
        process.env.ASAAS_SANDBOX === 'true'
          ? 'https://sandbox.asaas.com/api/v3'
          : 'https://api.asaas.com/v3';
      try {
        const custRes = await fetch(`${asaasBase}/customers`, {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            access_token: asaasKey,
          },
          body: JSON.stringify({
            name: order.customer.fullName,
            cpfCnpj: customerCpfCnpjDigits,
            email: order.customer.email,
            mobilePhone: order.customer.phone.replace(/\D/g, ''),
            postalCode: order.shippingAddress.cep,
            addressNumber: order.shippingAddress.number,
          }),
        });

        const custJson = (await custRes.json()) as { id?: string };
        if (custRes.ok && custJson.id) {
          const due = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10);
          const billingType =
            method === 'pix'
              ? 'PIX'
              : method === 'boleto'
                ? 'BOLETO'
                : 'CREDIT_CARD';

          const chargeRes = await fetch(`${asaasBase}/payments`, {
            method: 'POST',
            signal: AbortSignal.timeout(10000),
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              access_token: asaasKey,
            },
            body: JSON.stringify({
              customer: custJson.id,
              billingType,
              value: Number(total.toFixed(2)),
              dueDate: due,
              description: `Pedido ${order.orderCode} - Clima Solar`,
              externalReference: order.orderCode,
              ...(method === 'card' && order.payment.installments > 1
                ? {
                    installmentCount: order.payment.installments,
                    installmentValue: Number(
                      (total / order.payment.installments).toFixed(2)
                    ),
                  }
                : {}),
            }),
          });

          if (chargeRes.ok) {
            const charge = (await chargeRes.json()) as {
              id?: string;
              invoiceUrl?: string;
              bankSlipUrl?: string;
            };
            const gatewayRef = charge.id ?? null;

            if (method === 'pix' && gatewayRef) {
              const qrRes = await fetch(
                `${asaasBase}/payments/${gatewayRef}/pixQrCode`,
                {
                  signal: AbortSignal.timeout(7000),
                  headers: { Accept: 'application/json', access_token: asaasKey },
                }
              );
              const qrData = (await qrRes.json()) as {
                payload?: string;
                encodedImage?: string;
              };
              if (qrData.payload) {
                return {
                  ...order.payment,
                  provider: 'asaas',
                  pixCopyPaste: qrData.payload,
                  pixQrBase64: qrData.encodedImage ?? null,
                  checkoutUrl: safeExternalHttpsUrl(charge.invoiceUrl),
                  gatewayReference: gatewayRef,
                  gatewayNotice: 'QR Code Pix emitido via Asaas.',
                };
              }
            }

            if (method === 'boleto' && gatewayRef) {
              let barcode: string | null = null;
              try {
                const idRes = await fetch(
                  `${asaasBase}/payments/${gatewayRef}/identificationField`,
                  {
                    signal: AbortSignal.timeout(7000),
                    headers: { Accept: 'application/json', access_token: asaasKey },
                  }
                );
                if (idRes.ok) {
                  const idJson = (await idRes.json()) as {
                    identificationField?: string;
                  };
                  barcode = idJson.identificationField ?? null;
                }
              } catch {
                // optional barcode line
              }
              return {
                ...order.payment,
                provider: 'asaas',
                boletoUrl: safeExternalHttpsUrl(
                  charge.bankSlipUrl || charge.invoiceUrl
                ),
                boletoBarcode: barcode,
                gatewayReference: gatewayRef,
                gatewayNotice: 'Boleto registrado emitido via Asaas.',
              };
            }

            if (method === 'card' && charge.invoiceUrl) {
              return {
                ...order.payment,
                provider: 'asaas',
                checkoutUrl: safeExternalHttpsUrl(charge.invoiceUrl),
                gatewayReference: gatewayRef,
                gatewayNotice: 'Checkout seguro de cartão emitido via Asaas.',
              };
            }
          }
        }
      } catch {
        // Fallback below
      }
    }
  }

  // 3. Built-in BACEN EMVCo Pix BR Code when Pix key is configured
  if (method === 'pix' && payCfg.pixKey.trim()) {
    const brCode = generatePixBrCode({
      pixKey: payCfg.pixKey,
      beneficiaryName: payCfg.pixBeneficiary,
      city: payCfg.pixCity,
      amount: total,
      txid: order.orderCode,
    });
    if (brCode) {
      return {
        ...order.payment,
        provider: 'pix_direto',
        pixCopyPaste: brCode,
        gatewayNotice:
          'QR Code e Pix Copia e Cola gerados com o valor exato do seu pedido. Após pagar, envie o comprovante no WhatsApp ou informe o código do pedido.',
      };
    }
  }

  // 4. Clean fallback notice when gateway token / Pix key isn't yet configured
  return {
    ...order.payment,
    provider: 'pix_direto',
    gatewayNotice:
      method === 'card'
        ? 'Pedido registrado com segurança! Nossa equipe envia o link oficial de pagamento no cartão (até 6x) pelo WhatsApp ou ative o Mercado Pago/Asaas no servidor.'
        : method === 'boleto'
          ? 'Pedido registrado com segurança! Nossa equipe emite o boleto bancário registrado e envia para seu WhatsApp/e-mail.'
          : 'Pedido registrado! Configure a chave Pix da loja nas configurações ou confirme diretamente pelo WhatsApp.',
  };
}

function isProviderConfigured(settings: PersistedStoreSettings): boolean {
  const creds = getProviderCredentialsStatus();
  switch (settings.shippingProvider) {
    case 'melhor_envio':
      return creds.melhor_envio;
    case 'frenet':
      return creds.frenet;
    case 'correios':
      return creds.correios;
    case 'custom_carriers':
      return settings.customCarriers.some((c) => c.active);
    case 'none':
    default:
      return false;
  }
}

async function lookupCepAddress(cepDigits: string): Promise<CepAddressInfo | null> {
  try {
    const viaCepRes = await fetch(`https://viacep.com.br/ws/${cepDigits}/json/`, {
      signal: AbortSignal.timeout(5000),
    });
    if (viaCepRes.ok) {
      const data = (await viaCepRes.json()) as {
        erro?: boolean;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (!data.erro && data.localidade && data.uf) {
        return {
          cep: cepDigits,
          street: data.logradouro ?? '',
          neighborhood: data.bairro ?? '',
          city: data.localidade,
          state: data.uf,
        };
      }
    }
  } catch {
    // Fallback to BrasilAPI below
  }

  try {
    const brasilRes = await fetch(
      `https://brasilapi.com.br/api/cep/v2/${cepDigits}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (brasilRes.ok) {
      const data = (await brasilRes.json()) as {
        street?: string;
        neighborhood?: string;
        city?: string;
        state?: string;
      };
      if (data.city && data.state) {
        return {
          cep: cepDigits,
          street: data.street ?? '',
          neighborhood: data.neighborhood ?? '',
          city: data.city,
          state: data.state,
        };
      }
    }
  } catch {
    // Both CEP providers failed
  }

  return null;
}

async function quoteMelhorEnvio(params: {
  originCep: string;
  destinationCep: string;
  logistics: ResolvedProductLogistics;
  quantity: number;
  productId: string;
}): Promise<ShippingQuoteOption[]> {
  const token = process.env.MELHOR_ENVIO_TOKEN?.trim();
  if (!token || !params.logistics.weightKg || !params.logistics.dimensionsCm) {
    return [];
  }

  const baseUrl =
    process.env.MELHOR_ENVIO_SANDBOX === 'true'
      ? 'https://sandbox.melhorenvio.com.br'
      : 'https://melhorenvio.com.br';
  const userAgent =
    process.env.MELHOR_ENVIO_USER_AGENT?.trim() ||
    'ClimaSolarClimatizadores (contato@climasolar.com.br)';

  const res = await fetch(`${baseUrl}/api/v2/me/shipment/calculate`, {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'User-Agent': userAgent,
    },
    body: JSON.stringify({
      from: { postal_code: params.originCep },
      to: { postal_code: params.destinationCep },
      products: [
        {
          id: params.productId,
          width: Math.max(1, Math.round(params.logistics.dimensionsCm.widthCm)),
          height: Math.max(1, Math.round(params.logistics.dimensionsCm.heightCm)),
          length: Math.max(1, Math.round(params.logistics.dimensionsCm.lengthCm)),
          weight: Number(params.logistics.weightKg.toFixed(2)),
          insurance_value: params.logistics.price ?? 0,
          quantity: params.quantity,
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Melhor Envio retornou status ${res.status}`);
  }

  const rawList = (await res.json()) as Array<{
    id?: number | string;
    name?: string;
    price?: string | number;
    custom_price?: string | number;
    delivery_time?: number;
    custom_delivery_time?: number;
    error?: string;
    company?: { name?: string };
  }>;

  if (!Array.isArray(rawList)) return [];

  return rawList
    .filter((entry) => !entry.error && (entry.custom_price ?? entry.price))
    .map((entry) => ({
      id: `me-${entry.id ?? entry.name}`,
      carrier: entry.company?.name ?? 'Melhor Envio',
      service: entry.name ?? 'Entrega',
      price: Number(entry.custom_price ?? entry.price),
      deliveryDays:
        typeof (entry.custom_delivery_time ?? entry.delivery_time) === 'number'
          ? Number(entry.custom_delivery_time ?? entry.delivery_time)
          : null,
      provider: 'melhor_envio',
    }))
    .filter((q) => Number.isFinite(q.price) && q.price > 0);
}

async function quoteFrenet(params: {
  originCep: string;
  destinationCep: string;
  logistics: ResolvedProductLogistics;
  quantity: number;
}): Promise<ShippingQuoteOption[]> {
  const token = process.env.FRENET_TOKEN?.trim();
  if (!token || !params.logistics.weightKg || !params.logistics.dimensionsCm) {
    return [];
  }

  const res = await fetch('https://api.frenet.com.br/shipping/quote', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      token,
    },
    body: JSON.stringify({
      SellerCEP: params.originCep,
      RecipientCEP: params.destinationCep,
      ShipmentInvoiceValue: (params.logistics.price ?? 0) * params.quantity,
      ShippingItemArray: [
        {
          Height: Math.max(1, Math.round(params.logistics.dimensionsCm.heightCm)),
          Length: Math.max(1, Math.round(params.logistics.dimensionsCm.lengthCm)),
          Width: Math.max(1, Math.round(params.logistics.dimensionsCm.widthCm)),
          Weight: Number(params.logistics.weightKg.toFixed(2)),
          Quantity: params.quantity,
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Frenet retornou status ${res.status}`);
  }

  const data = (await res.json()) as {
    ShippingSevicesArray?: Array<{
      ServiceCode?: string;
      ServiceDescription?: string;
      Carrier?: string;
      ShippingPrice?: string | number;
      DeliveryTime?: string | number;
      Error?: boolean;
    }>;
  };

  return (data.ShippingSevicesArray ?? [])
    .filter(
      (s) => !s.Error && s.ShippingPrice !== undefined && Number(s.ShippingPrice) > 0
    )
    .map((s) => ({
      id: `frenet-${s.ServiceCode ?? s.ServiceDescription}`,
      carrier: s.Carrier ?? 'Transportadora',
      service: s.ServiceDescription ?? 'Frete',
      price: Number(s.ShippingPrice),
      deliveryDays: s.DeliveryTime ? Number(s.DeliveryTime) : null,
      provider: 'frenet',
    }));
}

async function quoteCorreios(params: {
  originCep: string;
  destinationCep: string;
  logistics: ResolvedProductLogistics;
  quantity: number;
}): Promise<ShippingQuoteOption[]> {
  const token = process.env.CORREIOS_TOKEN?.trim();
  if (!token || !params.logistics.weightKg || !params.logistics.dimensionsCm) {
    return [];
  }

  const pesoGramas = Math.max(
    1,
    Math.round(params.logistics.weightKg * params.quantity * 1000)
  );
  const services = [
    { code: '03298', name: 'PAC' },
    { code: '03220', name: 'SEDEX' },
  ];
  const results: ShippingQuoteOption[] = [];

  for (const svc of services) {
    const query = new URLSearchParams({
      cepOrigem: params.originCep,
      cepDestino: params.destinationCep,
      psObjeto: String(pesoGramas),
      tpObjeto: '2',
      comprimento: String(
        Math.max(16, Math.round(params.logistics.dimensionsCm.lengthCm))
      ),
      largura: String(
        Math.max(11, Math.round(params.logistics.dimensionsCm.widthCm))
      ),
      altura: String(
        Math.max(2, Math.round(params.logistics.dimensionsCm.heightCm * params.quantity))
      ),
    });

    const priceRes = await fetch(
      `https://api.correios.com.br/preco/v1/nacional/${svc.code}?${query.toString()}`,
      {
        signal: AbortSignal.timeout(7000),
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!priceRes.ok) continue;
    const priceJson = (await priceRes.json()) as {
      pcFinal?: string;
      txErro?: string;
    };
    if (priceJson.txErro || !priceJson.pcFinal) continue;
    const parsedPrice = Number(priceJson.pcFinal.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) continue;

    let deliveryDays: number | null = null;
    try {
      const prazoRes = await fetch(
        `https://api.correios.com.br/prazo/v1/nacional/${svc.code}?cepOrigem=${params.originCep}&cepDestino=${params.destinationCep}`,
        {
          signal: AbortSignal.timeout(5000),
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (prazoRes.ok) {
        const prazoJson = (await prazoRes.json()) as { prazoEntrega?: number };
        if (typeof prazoJson.prazoEntrega === 'number') {
          deliveryDays = prazoJson.prazoEntrega;
        }
      }
    } catch {
      // Optional delivery days
    }

    results.push({
      id: `correios-${svc.code}`,
      carrier: 'Correios',
      service: svc.name,
      price: parsedPrice,
      deliveryDays,
      provider: 'correios',
    });
  }

  return results;
}

function quoteCustomCarriers(
  rules: CustomCarrierRule[],
  destinationState: string | undefined,
  totalWeightKg: number
): ShippingQuoteOption[] {
  const ufUpper = destinationState?.toUpperCase() ?? '';
  return rules
    .filter((rule) => {
      if (!rule.active) return false;
      const matchesUf =
        rule.ufList.includes('*') ||
        (ufUpper !== '' && rule.ufList.map((u) => u.toUpperCase()).includes(ufUpper));
      const matchesWeight =
        totalWeightKg >= rule.minWeightKg && totalWeightKg <= rule.maxWeightKg;
      return matchesUf && matchesWeight;
    })
    .map((rule) => ({
      id: `carrier-${rule.id}`,
      carrier: rule.name,
      service: rule.service || 'Rodoviário',
      price: Number((rule.basePrice + totalWeightKg * rule.pricePerKg).toFixed(2)),
      deliveryDays: rule.estimatedDays > 0 ? rule.estimatedDays : null,
      provider: 'custom_carriers',
    }));
}

function createSlidingWindowRateLimiter(
  maxRequests: number,
  windowMs: number,
  customMessage?: string
) {
  const buckets = new Map<string, number[]>();
  const MAX_BUCKETS = 2500;

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    if (buckets.size >= MAX_BUCKETS) {
      for (const [key, timestamps] of buckets.entries()) {
        const active = timestamps.filter((ts) => now - ts < windowMs);
        if (active.length === 0) {
          buckets.delete(key);
        } else {
          buckets.set(key, active);
        }
        if (buckets.size < MAX_BUCKETS * 0.8) break;
      }
      if (buckets.size >= MAX_BUCKETS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey) buckets.delete(oldestKey);
      }
    }

    const recent = (buckets.get(ip) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error:
          customMessage ||
          'Muitas consultas seguidas. Aguarde alguns segundos e tente novamente ou fale conosco pelo WhatsApp.',
      });
      return;
    }
    recent.push(now);
    buckets.set(ip, recent);
    next();
  };
}

const SENSITIVE_PATH_PREFIXES = [
  '/data',
  '/.env',
  '/.git',
  '/.aistudio',
  '/server.ts',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/bun.lockb',
  '/tsconfig.json',
  '/vite.config.ts',
  '/metadata.json',
  '/walkthrough.md',
  '/implementation_plan.md',
];

function blockSensitivePathsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let decodedPath = req.path;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    res.status(400).type('text/plain').send('Bad request');
    return;
  }

  if (
    decodedPath.includes('\0') ||
    decodedPath.includes('..') ||
    req.originalUrl.toLowerCase().includes('%2e%2e')
  ) {
    res.status(404).type('text/plain').send('Not found');
    return;
  }

  const lower = decodedPath.toLowerCase();
  const isBlocked =
    SENSITIVE_PATH_PREFIXES.some(
      (prefix) => lower === prefix || lower.startsWith(`${prefix}/`)
    ) ||
    (/^\/\.[^/]+/.test(lower) && !lower.startsWith('/.well-known/'));

  if (isBlocked) {
    res.status(404).type('text/plain').send('Not found');
    return;
  }

  next();
}

function validateSameOriginMutation(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  const originHeader = req.get('origin');
  if (!originHeader) {
    const customHeader =
      req.get('x-requested-with') === 'XMLHttpRequest' ||
      Boolean(req.get('authorization')?.startsWith('Bearer '));
    if (customHeader || !originHeader) {
      next();
      return;
    }
  }

  try {
    const parsedOrigin = new URL(originHeader);
    const requestHost = String(
      req.get('x-forwarded-host') || req.get('host') || ''
    )
      .split(',')[0]
      .trim()
      .toLowerCase();

    const allowedHosts = new Set<string>();
    if (requestHost) allowedHosts.add(requestHost);
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl && appUrl !== 'MY_APP_URL') {
      try {
        const appHost = new URL(appUrl).host.toLowerCase();
        allowedHosts.add(appHost);
        if (appHost.startsWith('ais-dev-')) {
          allowedHosts.add(`ais-pre-${appHost.slice('ais-dev-'.length)}`);
        } else if (appHost.startsWith('ais-pre-')) {
          allowedHosts.add(`ais-dev-${appHost.slice('ais-pre-'.length)}`);
        }
      } catch {
        // ignore invalid APP_URL
      }
    }

    if (!allowedHosts.has(parsedOrigin.host.toLowerCase())) {
      res.status(403).json({ error: 'Origem da requisição não autorizada.' });
      return;
    }
  } catch {
    res.status(403).json({ error: 'Cabeçalho Origin inválido.' });
    return;
  }

  next();
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Block sensitive internal files/directories before any route or Vite dev middleware
  app.use(blockSensitivePathsMiddleware);

  // Defense-in-depth HTTP security headers (iframe-compatible for AI Studio preview & Google Maps embed)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; frame-src 'self' https://maps.google.com https://www.google.com https://*.google.com https://*.gstatic.com; connect-src 'self'"
    );
    if (req.secure || req.get('x-forwarded-proto') === 'https') {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains'
      );
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, private');
    next();
  });
  app.use('/api', validateSameOriginMutation);

  const cepRateLimiter = createSlidingWindowRateLimiter(45, 60_000);
  const quoteRateLimiter = createSlidingWindowRateLimiter(30, 60_000);
  const orderRateLimiter = createSlidingWindowRateLimiter(15, 60_000);
  const orderLookupRateLimiter = createSlidingWindowRateLimiter(
    12,
    5 * 60_000,
    'Muitas tentativas de consulta de pedido. Aguarde alguns minutos.'
  );
  const chatRateLimiter = createSlidingWindowRateLimiter(20, 60_000);
  const adminAuthRateLimiter = createSlidingWindowRateLimiter(
    8,
    5 * 60_000,
    'Muitas tentativas de acesso administrativo. Aguarde 5 minutos antes de tentar novamente.'
  );

  // Per-orderCode failed lookup lockout (guards 4-digit CPF/CNPJ suffix against brute-force)
  const failedLookupByOrder = new Map<
    string,
    { count: number; lockedUntil: number }
  >();
  // Consecutive failed admin login lockout
  let adminFailedState = { count: 0, lockedUntil: 0 };
  // Skip exhausted gemini-4-hydrogen temporarily when daily/RPM quota returns 429
  let geminiHydrogenCooldownUntil = 0;

  const isGeminiConfigured = (): boolean => {
    const key = process.env.GEMINI_API_KEY?.trim();
    return Boolean(key && key !== 'MY_GEMINI_API_KEY');
  };

  // Public Store Configuration (strips merchant private Pix key; exposes pixConfigured boolean only)
  app.get('/api/store-config', (_req, res) => {
    const settings = readStoreSettings();
    const publicPaymentConfig: PaymentConfigPublic = {
      ...settings.paymentConfig,
      pixKey: '',
    };
    res.json({
      whatsappNumber: settings.whatsappNumber,
      whatsappDisplay: settings.whatsappDisplay,
      originCep: settings.originCep,
      shippingProvider: settings.shippingProvider,
      providerConfigured: isProviderConfigured(settings),
      productOverrides: settings.productOverrides,
      paymentConfig: publicPaymentConfig,
      paymentGatewayConfigured: isPaymentGatewayActive(settings),
      pixConfigured:
        Boolean(settings.paymentConfig.pixKey.trim()) ||
        getPaymentCredentialsStatus().mercado_pago ||
        getPaymentCredentialsStatus().asaas,
      aiChatAvailable: isGeminiConfigured(),
    });
  });

  // Clima Solar AI Specialist Endpoint (Gemini + Google Search Grounding + Function Tools)
  const consultarCatalogoDeclaration: FunctionDeclaration = {
    name: 'consultar_catalogo_climasolar',
    description:
      'Consulta produtos, climatizadores Rotoplast, placas evaporativas, motores, bombas, hélices, elétrica, filtros, preços reais e códigos disponíveis no catálogo da Clima Solar.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description:
            'Termo de busca livre, ex: "motor S9", "placa 120x60", "bomba submersa", "roto 140", "hélice", "portátil", "inversor". Deixe vazio para listar resumo das categorias.',
        },
        categoryId: {
          type: Type.STRING,
          description:
            'Filtro opcional de categoria: climatizadores-portateis, climatizadores-industriais, placas-evaporativas, motores, bombas, helices, eletrica, filtros-colmeias, acessorios-manutencao.',
        },
      },
    },
  };

  const calcularClimatizacaoDeclaration: FunctionDeclaration = {
    name: 'calcular_climatizacao_ambiente',
    description:
      'Calcula a vazão de ar ideal em m³/h e recomenda modelos Rotoplast do catálogo da Clima Solar com base nas medidas, tipo de ambiente, abertura, calor e ocupação.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        areaM2: {
          type: Type.NUMBER,
          description: 'Área aproximada do ambiente em m² (ex: 120).',
        },
        lengthM: {
          type: Type.NUMBER,
          description: 'Comprimento do ambiente em metros (opcional se área já informada).',
        },
        widthM: {
          type: Type.NUMBER,
          description: 'Largura do ambiente em metros (opcional se área já informada).',
        },
        heightM: {
          type: Type.NUMBER,
          description: 'Pé-direito / altura em metros (padrão 3.5).',
        },
        environment: {
          type: Type.STRING,
          description:
            'Tipo de ambiente: residencia, comercio, loja, oficina, industria, galpao, igreja, academia, restaurante, salao ou outro.',
        },
        opening: {
          type: Type.STRING,
          description: 'Nível de abertura: fechado, semiaberto ou aberto.',
        },
        heatIntensity: {
          type: Type.STRING,
          description: 'Intensidade de calor: baixa, media ou alta.',
        },
        peopleCount: {
          type: Type.NUMBER,
          description: 'Quantidade média de pessoas no local.',
        },
        hasHeatEquipment: {
          type: Type.BOOLEAN,
          description: 'Se existem máquinas, fornos, motores ou equipamentos gerando calor.',
        },
      },
    },
  };

  app.post('/api/chat', chatRateLimiter, async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'O chat de dúvidas está temporariamente indisponível. Fale conosco pelo WhatsApp.',
      });
      return;
    }

    const body = req.body as {
      messages?: Array<{ role?: string; text?: string }>;
    };

    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    if (rawMessages.length === 0 || rawMessages.length > 14) {
      res.status(400).json({ error: 'Envie uma pergunta válida para iniciar.' });
      return;
    }

    const sanitizedMessages: Content[] = [];
    for (const msg of rawMessages) {
      const role = msg?.role === 'model' ? 'model' : msg?.role === 'user' ? 'user' : null;
      const text =
        typeof msg?.text === 'string'
          ? stripControlChars(msg.text, true).trim().slice(0, 800)
          : '';
      if (!role || !text) {
        res.status(400).json({ error: 'Mensagem inválida no histórico da conversa.' });
        return;
      }
      sanitizedMessages.push({ role, parts: [{ text }] });
    }

    if (sanitizedMessages[sanitizedMessages.length - 1]?.role !== 'user') {
      res.status(400).json({ error: 'A última mensagem deve ser sua pergunta.' });
      return;
    }

    const settings = readStoreSettings();
    const enabledPayments: string[] = [];
    if (settings.paymentConfig.enabledMethods.pix) {
      enabledPayments.push(
        settings.paymentConfig.pixDiscountPercent > 0
          ? `Pix (${settings.paymentConfig.pixDiscountPercent}% de desconto)`
          : 'Pix'
      );
    }
    if (settings.paymentConfig.enabledMethods.card) {
      enabledPayments.push(`Cartão em até ${settings.paymentConfig.maxInstallments}x`);
    }
    if (settings.paymentConfig.enabledMethods.boleto) {
      enabledPayments.push('Boleto Bancário');
    }

    const normalizeSearch = (value: string): string =>
      value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const executeChatTool = (
      name: string,
      args: Record<string, unknown> | undefined
    ): Record<string, unknown> => {
      if (name === 'consultar_catalogo_climasolar') {
        const query = typeof args?.query === 'string' ? args.query.trim() : '';
        const categoryId =
          typeof args?.categoryId === 'string' ? args.categoryId.trim() : '';
        const stopWords = new Set(['para', 'com', 'sem', 'dos', 'das', 'que', 'voces', 'tem', 'qual', 'quais', 'uma', 'uns', 'umas', 'por']);
        const tokens = normalizeSearch(query)
          .split(/\s+/)
          .filter((t) => t.length >= 2 && !stopWords.has(t));

        const scored = CATALOG_ITEMS.filter((item) =>
          categoryId ? item.categoryId === categoryId : true
        )
          .map((item) => {
            if (tokens.length === 0) return { item, score: 1 };
            const haystack = normalizeSearch(
              [
                item.name,
                item.categoryLabel,
                item.subcategory,
                item.brand || '',
                item.model || '',
                item.power || '',
                item.voltage || '',
                item.shortDescription,
                ...(item.highlights || []),
                ...(item.specs?.map((s) => `${s.label} ${s.value}`) || []),
              ].join(' ')
            );
            let matchedCount = 0;
            for (const tk of tokens) {
              if (haystack.includes(tk)) matchedCount += 1;
            }
            return { item, score: matchedCount };
          })
          .filter((entry) => entry.score > 0)
          .sort((a, b) => b.score - a.score);

        const filtered = scored.map((entry) => entry.item);

        const itemsToReturn = (filtered.length > 0 ? filtered : CATALOG_ITEMS.slice(0, 8))
          .slice(0, 12)
          .map((item) => {
            const log = resolveProductLogistics(item, settings.productOverrides[item.id]);
            return {
              id: item.id,
              name: item.name,
              category: item.categoryLabel,
              subcategory: item.subcategory,
              brand: item.brand || null,
              model: item.model || null,
              code: log.code || null,
              priceBRL:
                log.price !== null
                  ? `R$ ${log.price.toFixed(2).replace('.', ',')}`
                  : 'Sob consulta',
              power: item.power || null,
              voltage: item.voltage || null,
              shortDescription: item.shortDescription,
              specs: item.specs?.slice(0, 6) || [],
            };
          });

        return {
          totalMatched: filtered.length,
          showing: itemsToReturn.length,
          note:
            filtered.length === 0
              ? 'Nenhum item exato para os termos informados; listando sugestões gerais do catálogo.'
              : 'Itens encontrados no catálogo real da Clima Solar.',
          items: itemsToReturn,
        };
      }

      if (name === 'calcular_climatizacao_ambiente') {
        const validEnvs: RoomEnvironmentKind[] = [
          'residencia',
          'comercio',
          'loja',
          'oficina',
          'industria',
          'galpao',
          'igreja',
          'academia',
          'restaurante',
          'salao',
          'outro',
        ];
        const rawEnv = typeof args?.environment === 'string' ? args.environment.toLowerCase() : 'comercio';
        const environment: RoomEnvironmentKind = validEnvs.includes(rawEnv as RoomEnvironmentKind)
          ? (rawEnv as RoomEnvironmentKind)
          : 'comercio';

        const rawOpening = typeof args?.opening === 'string' ? args.opening.toLowerCase() : 'semiaberto';
        const opening: OpeningType =
          rawOpening === 'fechado' || rawOpening === 'aberto' || rawOpening === 'semiaberto'
            ? rawOpening
            : 'semiaberto';

        const rawHeat = typeof args?.heatIntensity === 'string' ? args.heatIntensity.toLowerCase() : 'media';
        const heatIntensity: HeatIntensity =
          rawHeat === 'baixa' || rawHeat === 'media' || rawHeat === 'alta'
            ? rawHeat
            : 'media';

        const lengthM = Number(args?.lengthM || 0);
        const widthM = Number(args?.widthM || 0);
        const areaM2 = Number(args?.areaM2 || (lengthM > 0 && widthM > 0 ? lengthM * widthM : 0));
        const heightM = Math.max(2, Math.min(20, Number(args?.heightM || 3.5) || 3.5));
        const peopleCount = Math.max(0, Math.round(Number(args?.peopleCount || 0) || 0));
        const hasHeatEquipment = Boolean(args?.hasHeatEquipment);

        if (!Number.isFinite(areaM2) || areaM2 <= 0) {
          return {
            error:
              'Informe a metragem em m² ou comprimento e largura válidos para realizar o cálculo.',
          };
        }

        const calcInput: AirflowCalculationInput =
          lengthM > 0 && widthM > 0
            ? {
                measurementMode: 'dimensions',
                areaM2Input: areaM2,
                ceilingHeightMInput: heightM,
                lengthMInput: lengthM,
                widthMInput: widthM,
                heightMInput: heightM,
                environment,
                opening,
                heatIntensity,
                peopleCount,
                hasHeatEquipment,
              }
            : {
                measurementMode: 'area',
                areaM2Input: areaM2,
                ceilingHeightMInput: heightM,
                lengthMInput: 0,
                widthMInput: 0,
                heightMInput: heightM,
                environment,
                opening,
                heatIntensity,
                peopleCount,
                hasHeatEquipment,
              };

        const models = buildDefaultAirflowModels();
        const result = calculateAirflowRecommendation(
          calcInput,
          models,
          DEFAULT_AIRFLOW_PARAMETERS,
          settings.productOverrides
        );

        const serializeOption = (opt: typeof result.recommended) =>
          opt
            ? {
                model: opt.entry.model,
                categoryTag: opt.entry.categoryTag,
                quantity: opt.quantity,
                unitAirflowM3h: opt.entry.airflowM3h,
                totalAirflowM3h: opt.totalAirflowM3h,
                coveragePercent: opt.coveragePercent,
                totalPowerKw: opt.totalPowerKw,
                unitPriceBRL:
                  opt.unitPrice !== null
                    ? `R$ ${opt.unitPrice.toFixed(2).replace('.', ',')}`
                    : 'Sob consulta',
              }
            : null;

        return {
          areaM2: result.areaM2,
          heightM: result.heightM,
          volumeM3: result.volumeM3,
          effectiveRenewalRatePerHour: result.effectiveRenewalRate,
          requiredAirflowM3h: result.requiredAirflowM3h,
          recommended: serializeOption(result.recommended),
          economicalAlternative: serializeOption(result.economicalAlternative),
          highPowerAlternative: serializeOption(result.highPowerAlternative),
          explanation: result.explanation,
        };
      }

      return { error: `Ferramenta desconhecida: ${name}` };
    };

    const compactCatalogSummary = CATALOG_ITEMS.map((item) => {
      const log = resolveProductLogistics(item, settings.productOverrides[item.id]);
      const priceInfo =
        log.price !== null
          ? `R$ ${log.price.toFixed(2).replace('.', ',')}`
          : 'Sob consulta';
      return `- ${item.name} (${item.categoryLabel}${item.model ? ` | Mod: ${item.model}` : ''}${log.code ? ` | Cód: ${log.code}` : ''} | ${priceInfo})`;
    }).join('\n');

    const baseCompanyHeader = [
      'Você é a Inteligência Artificial Especialista da Clima Solar Climatizadores (Tangará da Serra – MT).',
      'Responda exclusivamente em português do Brasil, de forma clara, inteligente, amigável e prática.',
      '',
      'DADOS OFICIAIS DA CLIMA SOLAR:',
      `- Endereço: ${COMPANY_INFO.address.full}`,
      `- WhatsApp/Telefone: ${settings.whatsappDisplay}`,
      `- Pagamento no site: ${enabledPayments.join(', ') || 'Pix, Cartão e Boleto'}`,
      '- Acompanhamento de pedidos: botão "Acompanhar Pedido" no site com código do pedido + 4 últimos dígitos do CPF/CNPJ.',
      '- Frete: calculado diretamente no card/página de cada produto informando o CEP.',
      '- Consultor Inteligente no site: também disponível para orçamento guiado completo e envio para o WhatsApp.',
    ];

    const toolsSystemInstruction = [
      ...baseCompanyHeader,
      '',
      'SUAS CAPACIDADES E EXTENSÕES DE IA:',
      '1. Você possui conhecimento técnico amplo de engenharia de climatização evaporativa, elétrica, hidráulica, conforto térmico, consumo energético (climatizador x ar-condicionado), manutenção preventiva/corretiva, diagnóstico de defeitos e assuntos gerais ou climáticos.',
      '2. Quando disponível, use a Pesquisa Google em tempo real para dados climáticos, normas técnicas, comparativos e dúvidas gerais além do catálogo.',
      '3. Você possui ferramentas integradas ao sistema da loja (execute-as via chamada de função, NUNCA escreva o nome da função no texto para o cliente):',
      '   - Chame `consultar_catalogo_climasolar` sempre que o cliente perguntar sobre produtos, peças de reposição, marcas, preços, códigos ou disponibilidade na Clima Solar.',
      '   - Chame `calcular_climatizacao_ambiente` sempre que o cliente informar medidas, metragem m² ou tipo de ambiente para dimensionar o climatizador Rotoplast ideal.',
      '',
      'DIRETRIZES:',
      '- NUNCA recuse uma pergunta só porque a informação não está no catálogo da loja: use seu conhecimento amplo de IA e a pesquisa para dar respostas completas e úteis.',
      '- Nunca escreva chamadas de código ou nomes internos de funções na resposta ao cliente.',
      '- Quando citar produtos, modelos, códigos ou preços da loja Clima Solar, use apenas os valores reais retornados pelas ferramentas (se "Sob consulta", informe exatamente assim).',
      '- Para peças antigas/compatibilidade incerta, explique tecnicamente o que medir (dimensões, tensão, eixo, vazão ou amperagem) e oriente confirmar com foto no WhatsApp.',
    ].join('\n');

    const plainSystemInstruction = [
      ...baseCompanyHeader,
      '',
      'SUAS CAPACIDADES DE IA:',
      '- Responda livremente sobre climatização evaporativa, elétrica, hidráulica, diagnóstico de defeitos, comparação com ar-condicionado, consumo de energia, cálculo estimado de vazão (m³/h = volume m³ x trocas/hora) e dúvidas gerais ou climáticas.',
      '- NUNCA escreva nomes de funções ou blocos de código na resposta.',
      '- Quando citar produtos ou preços da Clima Solar, utilize exclusivamente os itens reais listados abaixo (não invente códigos ou preços; informe "Sob consulta" quando aplicável):',
      compactCatalogSummary,
    ].join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY?.trim(),
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const hybridTools = [
        { googleSearch: {} },
        {
          functionDeclarations: [
            consultarCatalogoDeclaration,
            calcularClimatizacaoDeclaration,
          ],
        },
      ];
      const functionOnlyTools = [
        {
          functionDeclarations: [
            consultarCatalogoDeclaration,
            calcularClimatizacaoDeclaration,
          ],
        },
      ];

      type ToolMode = 'hybrid' | 'fn-only' | 'search-only' | 'plain';

      const searchOnlyTools = [{ googleSearch: {} }];

      const now = Date.now();
      const modelAttempts: Array<{
        model: string;
        useLowThinking: boolean;
        toolMode: ToolMode;
        delayMs: number;
        timeoutMs: number;
      }> = [
        ...(now >= geminiHydrogenCooldownUntil
          ? [
              {
                model: 'gemini-4-hydrogen',
                useLowThinking: true,
                toolMode: 'hybrid' as ToolMode,
                delayMs: 0,
                timeoutMs: 8500,
              },
            ]
          : []),
        {
          model: 'gemini-3.1-flash-lite',
          useLowThinking: false,
          toolMode: 'fn-only',
          delayMs: 0,
          timeoutMs: 8000,
        },
        {
          model: 'gemini-3.1-flash-lite',
          useLowThinking: false,
          toolMode: 'search-only',
          delayMs: 150,
          timeoutMs: 7500,
        },
        {
          model: 'gemini-3.1-flash-lite',
          useLowThinking: false,
          toolMode: 'plain',
          delayMs: 150,
          timeoutMs: 6500,
        },
      ];

      let reply: string | undefined;
      let sources: Array<{ title: string; url: string }> = [];
      let lastError: unknown = null;

      const withTimeout = <T>(promise: Promise<T>, timeoutMs: number): Promise<T> =>
        Promise.race([
          promise,
          new Promise<never>((_, reject) => {
            setTimeout(() => {
              reject(new Error('503 UNAVAILABLE timeout'));
            }, timeoutMs);
          }),
        ]);

      for (const attempt of modelAttempts) {
        if (attempt.delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
        }
        try {
          const activeTools =
            attempt.toolMode === 'hybrid'
              ? hybridTools
              : attempt.toolMode === 'fn-only'
                ? functionOnlyTools
                : attempt.toolMode === 'search-only'
                  ? searchOnlyTools
                  : undefined;

          const activeConfig = {
            systemInstruction:
              attempt.toolMode === 'plain' || attempt.toolMode === 'search-only'
                ? plainSystemInstruction
                : toolsSystemInstruction,
            ...(activeTools ? { tools: activeTools } : {}),
            ...(attempt.toolMode === 'hybrid'
              ? { toolConfig: { includeServerSideToolInvocations: true } }
              : {}),
            ...(attempt.useLowThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          };

          let conversation: Content[] = sanitizedMessages.map((m) => ({
            role: m.role,
            parts: m.parts ? [...m.parts] : [],
          }));

          let finalResponse = await withTimeout(
            ai.models.generateContent({
              model: attempt.model,
              contents: conversation,
              config: activeConfig,
            }),
            attempt.timeoutMs
          );

          // Execute up to 3 tool-calling turns cleanly (preserving thoughtSignature / toolCall parts)
          for (let round = 0; round < 3; round += 1) {
            const functionCalls = finalResponse.functionCalls;
            const previousContent = finalResponse.candidates?.[0]?.content;
            if (!functionCalls || functionCalls.length === 0 || !previousContent) {
              break;
            }

            const responseParts = functionCalls.map((call) => ({
              functionResponse: {
                id: call.id,
                name: call.name || 'consultar_catalogo_climasolar',
                response: executeChatTool(
                  call.name || '',
                  (call.args as Record<string, unknown> | undefined) ?? undefined
                ),
              },
            }));

            conversation = [
              ...conversation,
              previousContent,
              {
                role: 'user',
                parts: responseParts,
              },
            ];

            finalResponse = await withTimeout(
              ai.models.generateContent({
                model: attempt.model,
                contents: conversation,
                config: activeConfig,
              }),
              attempt.timeoutMs
            );
          }

          const candidate = finalResponse.text?.trim();
          if (candidate) {
            reply = candidate;
            const groundingChunks =
              finalResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
            if (Array.isArray(groundingChunks)) {
              const seen = new Set<string>();
              const collected: Array<{ title: string; url: string }> = [];
              for (const chunk of groundingChunks) {
                const rawUri = chunk?.web?.uri;
                const safeUri = rawUri ? safeExternalHttpsUrl(rawUri) : null;
                if (!safeUri || seen.has(safeUri)) continue;
                seen.add(safeUri);
                const rawTitle =
                  typeof chunk?.web?.title === 'string' && chunk.web.title.trim()
                    ? chunk.web.title.trim().slice(0, 80)
                    : new URL(safeUri).hostname;
                collected.push({ title: rawTitle, url: safeUri });
                if (collected.length >= 4) break;
              }
              sources = collected;
            }
            break;
          }
        } catch (attemptErr) {
          lastError = attemptErr;
          const attemptMsg =
            attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          if (
            attempt.model === 'gemini-4-hydrogen' &&
            (attemptMsg.includes('429') || attemptMsg.includes('RESOURCE_EXHAUSTED'))
          ) {
            geminiHydrogenCooldownUntil = Date.now() + 5 * 60_000;
          }
          const isRecoverableAttempt =
            attemptMsg.includes('503') ||
            attemptMsg.includes('UNAVAILABLE') ||
            attemptMsg.includes('429') ||
            attemptMsg.includes('RESOURCE_EXHAUSTED') ||
            attemptMsg.includes('high demand') ||
            attemptMsg.includes('timeout') ||
            attemptMsg.includes('400') ||
            attemptMsg.includes('INVALID_ARGUMENT') ||
            attemptMsg.includes('not supported') ||
            attemptMsg.includes('Tool');
          if (!isRecoverableAttempt) {
            throw attemptErr;
          }
        }
      }

      if (!reply && lastError) {
        throw lastError;
      }

      if (!reply) {
        res.status(502).json({
          error: 'Não consegui formular uma resposta agora. Tente novamente ou fale no WhatsApp.',
        });
        return;
      }

      res.json({ reply, sources });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const safeMsg = msg.replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]');
      console.error('[ClimaSolar /api/chat error]', safeMsg);
      if (safeMsg.includes('429') || safeMsg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Muitas perguntas seguidas no momento. Aguarde alguns segundos ou chame no WhatsApp.',
        });
        return;
      }
      res.status(502).json({
        error: 'Não foi possível responder agora pelo chat. Nossa equipe pode te atender na hora pelo WhatsApp.',
      });
    }
  });

  // Real CEP Lookup Proxy
  app.get('/api/cep/:cep', cepRateLimiter, async (req, res) => {
    const cleanCep = String(req.params.cep || '').replace(/\D/g, '');
    if (!/^\d{8}$/.test(cleanCep)) {
      res.status(400).json({ error: 'Informe um CEP válido com 8 dígitos.' });
      return;
    }

    const address = await lookupCepAddress(cleanCep);
    if (!address) {
      res.status(404).json({
        error: 'CEP não encontrado ou serviço temporariamente indisponível.',
      });
      return;
    }

    res.json(address);
  });

  // Freight Calculation Endpoint (never invents dimensions, weights, or prices)
  app.post('/api/shipping/quote', quoteRateLimiter, async (req, res) => {
    const body = req.body as {
      productId?: string;
      destinationCep?: string;
      quantity?: number;
    };

    const productId = String(body?.productId ?? '').trim();
    const destinationCep = String(body?.destinationCep ?? '').replace(/\D/g, '');
    const quantity = Math.max(
      1,
      Math.min(99, Math.floor(Number(body?.quantity) || 1))
    );

    if (!/^\d{8}$/.test(destinationCep)) {
      res
        .status(400)
        .json({ error: 'Informe um CEP de destino válido com 8 dígitos.' });
      return;
    }

    const item = CATALOG_ITEMS.find((p) => p.id === productId);
    if (!item) {
      res.status(404).json({ error: 'Produto não encontrado no catálogo.' });
      return;
    }

    const settings = readStoreSettings();
    const logistics = resolveProductLogistics(
      item,
      settings.productOverrides[item.id]
    );
    const address = await lookupCepAddress(destinationCep);

    if (!address) {
      res.status(404).json({
        error:
          'Não foi possível localizar o CEP informado. Verifique os 8 dígitos e tente novamente.',
      });
      return;
    }

    if (
      !logistics.hasCompleteLogistics ||
      !logistics.weightKg ||
      !logistics.dimensionsCm
    ) {
      res.json({
        configured: isProviderConfigured(settings),
        provider: settings.shippingProvider,
        address,
        logistics,
        missingLogistics: true,
        quotes: [],
        message:
          'Este item ainda não possui peso ou medidas completas cadastradas para cotação automática. Consulte o frete diretamente com nossa equipe pelo WhatsApp.',
      });
      return;
    }

    const provider = settings.shippingProvider;
    const creds = getProviderCredentialsStatus();

    if (
      provider === 'none' ||
      (provider === 'melhor_envio' && !creds.melhor_envio) ||
      (provider === 'frenet' && !creds.frenet) ||
      (provider === 'correios' && !creds.correios)
    ) {
      res.json({
        configured: false,
        provider,
        address,
        logistics,
        missingLogistics: false,
        quotes: [],
        message:
          'O cálculo automático de frete ainda não está ativado no servidor. Consulte o valor e prazo real de entrega com nossa equipe pelo WhatsApp.',
      });
      return;
    }

    try {
      let quotes: ShippingQuoteOption[] = [];

      if (provider === 'melhor_envio') {
        quotes = await quoteMelhorEnvio({
          originCep: settings.originCep,
          destinationCep,
          logistics,
          quantity,
          productId: item.id,
        });
      } else if (provider === 'frenet') {
        quotes = await quoteFrenet({
          originCep: settings.originCep,
          destinationCep,
          logistics,
          quantity,
        });
      } else if (provider === 'correios') {
        quotes = await quoteCorreios({
          originCep: settings.originCep,
          destinationCep,
          logistics,
          quantity,
        });
      } else if (provider === 'custom_carriers') {
        quotes = quoteCustomCarriers(
          settings.customCarriers,
          address.state,
          logistics.weightKg * quantity
        );
      }

      const sortedQuotes = [...quotes]
        .sort((a, b) => a.price - b.price)
        .map((q, idx) => ({ ...q, isCheapest: idx === 0 }));

      res.json({
        configured: true,
        provider,
        address,
        logistics,
        missingLogistics: false,
        quotes: sortedQuotes,
        message:
          sortedQuotes.length === 0
            ? 'Nenhuma transportadora retornou opção automática para este CEP/peso. Solicite cotação direta pelo WhatsApp.'
            : undefined,
      });
    } catch {
      res.status(502).json({
        configured: true,
        provider,
        address,
        logistics,
        quotes: [],
        error:
          'Falha momentânea ao consultar o serviço de frete. Você pode confirmar o envio diretamente pelo WhatsApp.',
      });
    }
  });

  // Create Verified Site Order (Pix / Cartão / Boleto)
  app.post('/api/orders', orderRateLimiter, async (req, res) => {
    const body = req.body as {
      items?: Array<{ productId?: string; quantity?: number }>;
      customer?: {
        fullName?: string;
        email?: string;
        phone?: string;
        cpfCnpj?: string;
      };
      shippingAddress?: {
        cep?: string;
        street?: string;
        number?: string;
        complement?: string;
        neighborhood?: string;
        city?: string;
        state?: string;
      };
      paymentMethod?: PaymentMethodId;
      installments?: number;
      selectedShippingId?: string;
      notes?: string;
    };

    const settings = readStoreSettings();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 30) {
      res.status(400).json({ error: 'Adicione ao menos 1 item válido ao pedido.' });
      return;
    }

    const mergedQuantities = new Map<string, number>();
    for (const entry of rawItems) {
      const pid = String(entry?.productId ?? '').trim();
      const qty = Math.max(1, Math.min(99, Math.floor(Number(entry?.quantity) || 1)));
      if (!CATALOG_ITEMS.some((p) => p.id === pid)) {
        res.status(400).json({ error: 'Produto inválido no carrinho.' });
        return;
      }
      mergedQuantities.set(pid, Math.min(99, (mergedQuantities.get(pid) ?? 0) + qty));
    }

    const fullName = stripControlChars(String(body?.customer?.fullName ?? ''))
      .trim()
      .slice(0, 120);
    const email = stripControlChars(String(body?.customer?.email ?? ''))
      .trim()
      .slice(0, 140);
    const phoneDigits = String(body?.customer?.phone ?? '').replace(/\D/g, '');
    const docCheck = validateCpfOrCnpj(String(body?.customer?.cpfCnpj ?? ''));

    if (fullName.length < 3) {
      res.status(400).json({ error: 'Informe seu nome completo.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Informe um e-mail válido.' });
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      res.status(400).json({ error: 'Informe um telefone/WhatsApp válido com DDD.' });
      return;
    }
    if (!docCheck.valid || !docCheck.type) {
      res.status(400).json({ error: 'CPF ou CNPJ inválido. Verifique os dígitos.' });
      return;
    }

    const cepClean = String(body?.shippingAddress?.cep ?? '').replace(/\D/g, '');
    const street = stripControlChars(String(body?.shippingAddress?.street ?? ''))
      .trim()
      .slice(0, 140);
    const number = stripControlChars(String(body?.shippingAddress?.number ?? ''))
      .trim()
      .slice(0, 24);
    const complement = stripControlChars(
      String(body?.shippingAddress?.complement ?? '')
    )
      .trim()
      .slice(0, 80);
    const neighborhood = stripControlChars(
      String(body?.shippingAddress?.neighborhood ?? '')
    )
      .trim()
      .slice(0, 80);
    const city = stripControlChars(String(body?.shippingAddress?.city ?? ''))
      .trim()
      .slice(0, 80);
    const state = stripControlChars(String(body?.shippingAddress?.state ?? ''))
      .trim()
      .toUpperCase()
      .slice(0, 2);

    if (!/^\d{8}$/.test(cepClean) || !street || !number || !city || !/^[A-Z]{2}$/.test(state)) {
      res.status(400).json({
        error: 'Preencha o endereço completo de entrega (CEP, rua, número, cidade e UF).',
      });
      return;
    }

    const paymentMethod = body?.paymentMethod;
    if (
      paymentMethod !== 'pix' &&
      paymentMethod !== 'card' &&
      paymentMethod !== 'boleto'
    ) {
      res.status(400).json({ error: 'Selecione Pix, Cartão ou Boleto.' });
      return;
    }

    if (!settings.paymentConfig.enabledMethods[paymentMethod]) {
      res.status(400).json({ error: 'Forma de pagamento indisponível no momento.' });
      return;
    }

    const installments =
      paymentMethod === 'card'
        ? Math.max(
            1,
            Math.min(
              settings.paymentConfig.maxInstallments,
              Math.round(Number(body?.installments) || 1)
            )
          )
        : 1;

    // Authoritative price calculation strictly from server CATALOG_ITEMS + overrides
    const orderItems: PersistedOrderItem[] = [];
    let hasAllPrices = true;
    let subtotalAcc = 0;

    for (const [productId, quantity] of mergedQuantities.entries()) {
      const catalogItem = CATALOG_ITEMS.find((p) => p.id === productId)!;
      const log = resolveProductLogistics(
        catalogItem,
        settings.productOverrides[productId]
      );
      const unitPrice = log.price;
      const lineTotal =
        unitPrice !== null ? Number((unitPrice * quantity).toFixed(2)) : null;

      if (lineTotal === null) {
        hasAllPrices = false;
      } else {
        subtotalAcc += lineTotal;
      }

      orderItems.push({
        productId: catalogItem.id,
        name: catalogItem.name,
        model: catalogItem.model,
        code: log.code,
        quantity,
        unitPrice,
        lineTotal,
      });
    }

    const subtotal = hasAllPrices ? Number(subtotalAcc.toFixed(2)) : null;
    const pixDiscount =
      hasAllPrices &&
      subtotal !== null &&
      paymentMethod === 'pix' &&
      settings.paymentConfig.pixDiscountPercent > 0
        ? Number(
            (subtotal * (settings.paymentConfig.pixDiscountPercent / 100)).toFixed(2)
          )
        : 0;

    // Server-side shipping recalculation for single-product or custom carriers when configured
    let shippingPrice: number | null = null;
    let shippingCarrier: string | null = null;
    const selectedShippingId = String(body?.selectedShippingId ?? '').trim();

    if (
      selectedShippingId &&
      isProviderConfigured(settings) &&
      orderItems.length === 1
    ) {
      try {
        const onlyItem = CATALOG_ITEMS.find((p) => p.id === orderItems[0].productId)!;
        const onlyLog = resolveProductLogistics(
          onlyItem,
          settings.productOverrides[onlyItem.id]
        );
        if (onlyLog.hasCompleteLogistics && onlyLog.weightKg && onlyLog.dimensionsCm) {
          let quotes: ShippingQuoteOption[] = [];
          if (settings.shippingProvider === 'melhor_envio') {
            quotes = await quoteMelhorEnvio({
              originCep: settings.originCep,
              destinationCep: cepClean,
              logistics: onlyLog,
              quantity: orderItems[0].quantity,
              productId: onlyItem.id,
            });
          } else if (settings.shippingProvider === 'frenet') {
            quotes = await quoteFrenet({
              originCep: settings.originCep,
              destinationCep: cepClean,
              logistics: onlyLog,
              quantity: orderItems[0].quantity,
            });
          } else if (settings.shippingProvider === 'correios') {
            quotes = await quoteCorreios({
              originCep: settings.originCep,
              destinationCep: cepClean,
              logistics: onlyLog,
              quantity: orderItems[0].quantity,
            });
          } else if (settings.shippingProvider === 'custom_carriers') {
            quotes = quoteCustomCarriers(
              settings.customCarriers,
              state,
              onlyLog.weightKg * orderItems[0].quantity
            );
          }

          const matched = quotes.find((q) => q.id === selectedShippingId);
          if (matched && Number.isFinite(matched.price) && matched.price >= 0) {
            shippingPrice = Number(matched.price.toFixed(2));
            shippingCarrier = `${matched.carrier} · ${matched.service}`;
          }
        }
      } catch {
        // Shipping falls back to store confirmation
      }
    }

    const total =
      hasAllPrices && subtotal !== null
        ? Number((Math.max(0, subtotal - pixDiscount) + (shippingPrice ?? 0)).toFixed(2))
        : null;

    const nowIso = new Date().toISOString();
    const datePart = nowIso.slice(0, 10).replace(/-/g, '');
    const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderCode = `CS-${datePart}-${randPart}`;
    const accessToken = crypto.randomBytes(24).toString('hex');

    // Data minimization: store only masked CPF/CNPJ and last 4 digits at rest on disk
    const draftOrder: PersistedOrderRecord = {
      orderCode,
      accessToken,
      createdAt: nowIso,
      updatedAt: nowIso,
      status: hasAllPrices ? 'aguardando_pagamento' : 'aguardando_cotacao',
      customer: {
        fullName,
        email,
        phone: phoneDigits,
        cpfCnpjMasked: maskCpfOrCnpj(docCheck.digits),
        cpfCnpjLast4: docCheck.digits.slice(-4),
        cpfCnpjType: docCheck.type,
      },
      shippingAddress: {
        cep: cepClean,
        street,
        number,
        complement,
        neighborhood,
        city,
        state,
      },
      items: orderItems,
      pricing: {
        hasAllPrices,
        subtotal,
        pixDiscount,
        shippingPrice,
        shippingCarrier,
        total,
      },
      payment: {
        method: paymentMethod,
        provider: settings.paymentConfig.paymentProvider,
        installments,
      },
      notes: stripControlChars(String(body?.notes ?? ''), true)
        .trim()
        .slice(0, 300),
    };

    const originUrl = resolveTrustedOriginUrl(req);

    draftOrder.payment = await processGatewayPayment({
      order: draftOrder,
      customerCpfCnpjDigits: docCheck.digits,
      settings,
      originUrl,
    });

    const orders = readOrders();
    orders.unshift(draftOrder);
    writeOrders(orders);

    res.status(201).json({
      order: toPublicOrderReceipt(draftOrder, true),
    });
  });

  // Verified Order Tracking Lookup (requires Order Code + last 4 digits of CPF/CNPJ OR accessToken)
  app.get('/api/orders/lookup', orderLookupRateLimiter, (req, res) => {
    const code = String(req.query.code ?? '').trim().toUpperCase();
    const doc4 = String(req.query.doc4 ?? '').replace(/\D/g, '').slice(-4);
    const tokenHeader = String(req.headers['x-order-token'] ?? '').trim();

    if (!/^CS-\d{8}-[A-F0-9]{4,8}$/.test(code)) {
      res.status(400).json({ error: 'Informe um código de pedido válido.' });
      return;
    }

    const lockEntry = failedLookupByOrder.get(code);
    if (lockEntry && lockEntry.lockedUntil > Date.now()) {
      res.status(429).json({
        error: 'Consulta temporariamente bloqueada para este pedido. Aguarde alguns minutos.',
      });
      return;
    }

    const order = readOrders().find((o) => o.orderCode.toUpperCase() === code);
    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }

    const tokenMatches =
      tokenHeader.length > 0 && constantTimeEquals(tokenHeader, order.accessToken);
    const expectedLast4 = getOrderDocumentLast4(order);
    const docMatches =
      doc4.length === 4 &&
      expectedLast4.length === 4 &&
      constantTimeEquals(doc4, expectedLast4);

    if (!tokenMatches && !docMatches) {
      const nextCount = (lockEntry?.count ?? 0) + 1;
      failedLookupByOrder.set(code, {
        count: nextCount,
        lockedUntil: nextCount >= 5 ? Date.now() + 10 * 60_000 : 0,
      });
      res.status(403).json({
        error: 'Informe os 4 últimos dígitos do CPF/CNPJ do comprador para consultar este pedido.',
      });
      return;
    }

    failedLookupByOrder.delete(code);
    res.json({ order: toPublicOrderReceipt(order, false) });
  });

  // Admin Auth Status
  app.get('/api/admin/status', (_req, res) => {
    const auth = readAdminAuth();
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    res.json({
      configured: Boolean(auth || envPass),
      envLocked: Boolean(envPass),
      shippingCredentialsStatus: getProviderCredentialsStatus(),
      paymentCredentialsStatus: getPaymentCredentialsStatus(),
    });
  });

  // First-time Admin Claim (atomic exclusive file creation; minimum 8 characters)
  app.post('/api/admin/claim', adminAuthRateLimiter, (req, res) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass || readAdminAuth()) {
      res
        .status(409)
        .json({ error: 'Acesso administrativo já configurado. Faça login.' });
      return;
    }

    const passcode = String(
      (req.body as { passcode?: string })?.passcode ?? ''
    ).trim();
    if (passcode.length < 8 || passcode.length > 128) {
      res
        .status(400)
        .json({ error: 'Defina uma senha com pelo menos 8 caracteres.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(passcode, salt);
    const file = resolveSafeDataFile('admin-auth.json');
    try {
      fs.writeFileSync(
        file,
        JSON.stringify(
          { salt, hash, claimedAt: new Date().toISOString() },
          null,
          2
        ),
        { encoding: 'utf8', flag: 'wx', mode: 0o600 }
      );
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'EEXIST') {
        res
          .status(409)
          .json({ error: 'Acesso administrativo já configurado. Faça login.' });
        return;
      }
      throw err;
    }

    res.json({ token: signAdminToken() });
  });

  // Admin Login (rate-limited + cooldown lockout after 5 consecutive failures)
  app.post('/api/admin/login', adminAuthRateLimiter, (req, res) => {
    if (adminFailedState.lockedUntil > Date.now()) {
      res.status(429).json({
        error: 'Muitas tentativas incorretas. Aguarde 1 minuto antes de tentar novamente.',
      });
      return;
    }

    const passcode = String(
      (req.body as { passcode?: string })?.passcode ?? ''
    ).trim();
    const envPass = process.env.ADMIN_PASSCODE?.trim();

    if (envPass) {
      if (!constantTimeEquals(passcode, envPass)) {
        const nextCount = adminFailedState.count + 1;
        adminFailedState = {
          count: nextCount,
          lockedUntil: nextCount >= 5 ? Date.now() + 60_000 : 0,
        };
        res.status(401).json({ error: 'Senha administrativa incorreta.' });
        return;
      }
      adminFailedState = { count: 0, lockedUntil: 0 };
      res.json({ token: signAdminToken() });
      return;
    }

    const auth = readAdminAuth();
    if (!auth) {
      res
        .status(400)
        .json({ error: 'Admin ainda não configurado. Defina uma senha primeiro.' });
      return;
    }

    const candidateHash = hashPassword(passcode, auth.salt);
    if (!constantTimeEquals(candidateHash, auth.hash)) {
      const nextCount = adminFailedState.count + 1;
      adminFailedState = {
        count: nextCount,
        lockedUntil: nextCount >= 5 ? Date.now() + 60_000 : 0,
      };
      res.status(401).json({ error: 'Senha administrativa incorreta.' });
      return;
    }

    adminFailedState = { count: 0, lockedUntil: 0 };
    res.json({ token: signAdminToken() });
  });

  // Server-side Admin Session Revocation
  app.post('/api/admin/logout', requireAdminAuth, (req, res) => {
    const token = req.headers.authorization?.slice(7).trim() ?? '';
    const decoded = decodeAndVerifyAdminToken(token);
    if (decoded.jti && decoded.exp) {
      REVOKED_ADMIN_JTIS.set(decoded.jti, decoded.exp);
    }
    res.json({ ok: true });
  });

  // Protected Admin Settings Read
  app.get('/api/admin/settings', requireAdminAuth, (_req, res) => {
    res.json({
      settings: readStoreSettings(),
      shippingCredentialsStatus: getProviderCredentialsStatus(),
      paymentCredentialsStatus: getPaymentCredentialsStatus(),
    });
  });

  // Protected Admin Orders List
  app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    const orders = readOrders().map((o) => toPublicOrderReceipt(o, false));
    res.json({ orders });
  });

  // Protected Admin Order Status Update
  app.patch('/api/admin/orders/:code', requireAdminAuth, (req, res) => {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    const nextStatus = String((req.body as { status?: string })?.status ?? '').trim() as OrderStatusId;
    const validStatuses = new Set<OrderStatusId>([
      'aguardando_pagamento',
      'aguardando_cotacao',
      'pago',
      'em_separacao',
      'enviado',
      'cancelado',
    ]);
    if (!validStatuses.has(nextStatus)) {
      res.status(400).json({ error: 'Status de pedido inválido.' });
      return;
    }

    const orders = readOrders();
    const idx = orders.findIndex((o) => o.orderCode.toUpperCase() === code);
    if (idx === -1) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }

    orders[idx] = {
      ...orders[idx],
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    writeOrders(orders);
    res.json({ order: toPublicOrderReceipt(orders[idx], false) });
  });

  // Protected Admin Settings Update
  app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
    const body = req.body as Partial<PersistedStoreSettings>;
    const current = readStoreSettings();

    let nextWhatsapp = current.whatsappNumber;
    if (typeof body.whatsappNumber === 'string' && body.whatsappNumber.trim()) {
      const normalized = normalizeWhatsAppDigits(body.whatsappNumber);
      if (!normalized) {
        res.status(400).json({
          error: 'Número de WhatsApp inválido. Informe DDD + número.',
        });
        return;
      }
      nextWhatsapp = normalized;
    }

    let nextOriginCep = current.originCep;
    if (typeof body.originCep === 'string' && body.originCep.trim()) {
      const cleanCep = body.originCep.replace(/\D/g, '');
      if (cleanCep.length !== 8) {
        res.status(400).json({
          error: 'CEP de origem inválido. Informe 8 dígitos.',
        });
        return;
      }
      nextOriginCep = cleanCep;
    }

    const validProviders = new Set<ShippingProviderId>([
      'none',
      'melhor_envio',
      'frenet',
      'correios',
      'custom_carriers',
    ]);
    const nextProvider =
      body.shippingProvider && validProviders.has(body.shippingProvider)
        ? body.shippingProvider
        : current.shippingProvider;

    const nextCarriers = Array.isArray(body.customCarriers)
      ? body.customCarriers
          .filter(
            (c) =>
              c &&
              typeof c.name === 'string' &&
              c.name.trim() !== '' &&
              Array.isArray(c.ufList)
          )
          .map((c) => ({
            id: String(c.id || crypto.randomUUID()),
            name: c.name.trim(),
            service: String(c.service || 'Rodoviário').trim(),
            ufList: c.ufList.map((u) => String(u).trim().toUpperCase()).filter(Boolean),
            minWeightKg: Math.max(0, Number(c.minWeightKg) || 0),
            maxWeightKg: Math.max(0.1, Number(c.maxWeightKg) || 999),
            basePrice: Math.max(0, Number(c.basePrice) || 0),
            pricePerKg: Math.max(0, Number(c.pricePerKg) || 0),
            estimatedDays: Math.max(1, Math.round(Number(c.estimatedDays) || 1)),
            active: Boolean(c.active),
          }))
      : current.customCarriers;

    const nextPaymentConfig = sanitizePaymentConfig(
      body.paymentConfig,
      current.paymentConfig
    );

    const updated: PersistedStoreSettings = {
      whatsappNumber: nextWhatsapp,
      whatsappDisplay: formatPhoneDisplay(nextWhatsapp),
      originCep: nextOriginCep,
      shippingProvider: nextProvider,
      customCarriers: nextCarriers,
      productOverrides: current.productOverrides,
      paymentConfig: nextPaymentConfig,
    };

    writeStoreSettings(updated);
    res.json({
      settings: updated,
      shippingCredentialsStatus: getProviderCredentialsStatus(),
      paymentCredentialsStatus: getPaymentCredentialsStatus(),
    });
  });

  // Protected Product Price/Code/Logistics Override Update
  app.put('/api/admin/product-override', requireAdminAuth, (req, res) => {
    const body = req.body as {
      productId?: string;
      override?: ProductOverride;
    };

    const productId = String(body?.productId ?? '').trim();
    const exists = CATALOG_ITEMS.some((p) => p.id === productId);
    if (!exists) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }

    const current = readStoreSettings();
    const raw = body.override ?? {};
    const sanitized: ProductOverride = {};

    if (raw.price !== undefined && raw.price !== null && Number(raw.price) > 0) {
      sanitized.price = Number(Number(raw.price).toFixed(2));
    }
    if (typeof raw.code === 'string' && raw.code.trim()) {
      sanitized.code = raw.code.trim().slice(0, 60);
    }
    if (
      raw.weightKg !== undefined &&
      raw.weightKg !== null &&
      Number(raw.weightKg) > 0
    ) {
      sanitized.weightKg = Number(Number(raw.weightKg).toFixed(2));
    }
    if (
      raw.heightCm !== undefined &&
      raw.heightCm !== null &&
      Number(raw.heightCm) > 0
    ) {
      sanitized.heightCm = Number(Number(raw.heightCm).toFixed(1));
    }
    if (
      raw.widthCm !== undefined &&
      raw.widthCm !== null &&
      Number(raw.widthCm) > 0
    ) {
      sanitized.widthCm = Number(Number(raw.widthCm).toFixed(1));
    }
    if (
      raw.lengthCm !== undefined &&
      raw.lengthCm !== null &&
      Number(raw.lengthCm) > 0
    ) {
      sanitized.lengthCm = Number(Number(raw.lengthCm).toFixed(1));
    }

    const nextOverrides = { ...current.productOverrides };
    if (Object.keys(sanitized).length === 0) {
      delete nextOverrides[productId];
    } else {
      nextOverrides[productId] = sanitized;
    }

    const updated: PersistedStoreSettings = {
      ...current,
      productOverrides: nextOverrides,
    };
    writeStoreSettings(updated);
    res.json({ productOverrides: updated.productOverrides });
  });

  // Safe JSON error handler (prevents leaking stack traces or internal server details)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Formato JSON inválido na requisição.' });
      return;
    }
    res.status(500).json({ error: 'Erro interno no servidor.' });
  });

  return app;
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clima Solar server listening on http://localhost:${PORT}`);
  });
}

const isDirectEntry =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;

if (isDirectEntry && process.env.CLIMA_SOLAR_NO_LISTEN !== 'true') {
  void startServer();
}
