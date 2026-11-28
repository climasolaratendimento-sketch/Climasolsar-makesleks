import { useEffect, useMemo, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  X,
  ShieldCheck,
  QrCode,
  CreditCard,
  Barcode,
  MapPin,
  Copy,
  ExternalLink,
  CheckCircle2,
  Truck,
  ArrowRight,
  PackageCheck,
  AlertTriangle,
  Search,
} from 'lucide-react';
import { CATALOG_ITEMS } from '../data/catalog';
import { useCart, type OrderReceipt } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreConfigContext';
import {
  formatBRL,
  formatCep,
  resolveProductLogistics,
  type ShippingQuoteOption,
} from '../utils/productLogistics';
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  formatCpfOrCnpj,
  formatPhoneBr,
  safeExternalHttpsUrl,
  validateCpfOrCnpj,
  type PaymentMethodId,
} from '../utils/paymentUtils';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';

const BR_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function CheckoutModal() {
  const {
    items,
    isCheckoutOpen,
    closeCheckout,
    clearCart,
    setLastOrder,
    openOrderTracker,
    preselectedCep,
    preselectedShippingId,
  } = useCart();

  const {
    productOverrides,
    paymentConfig,
    providerConfigured,
    buildConfiguredWhatsAppUrl,
  } = useStoreConfig();

  const { showToast } = useToast();

  // Customer fields
  const [fullName, setFullName] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Shipping address fields
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('MT');
  const [cepLoading, setCepLoading] = useState(false);

  // Freight options (when single item with complete logistics + configured provider)
  const [shippingQuotes, setShippingQuotes] = useState<ShippingQuoteOption[]>([]);
  const [selectedShippingId, setSelectedShippingId] = useState<string>('');
  const [quotesLoading, setQuotesLoading] = useState(false);

  // Payment fields
  const firstEnabledMethod = useMemo<PaymentMethodId>(() => {
    if (paymentConfig.enabledMethods.pix) return 'pix';
    if (paymentConfig.enabledMethods.card) return 'card';
    if (paymentConfig.enabledMethods.boleto) return 'boleto';
    return 'pix';
  }, [paymentConfig.enabledMethods]);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodId>(firstEnabledMethod);
  const [installments, setInstallments] = useState(1);
  const [notes, setNotes] = useState('');

  // Submission & receipt state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
  const [pixQrDataUrl, setPixQrDataUrl] = useState<string | null>(null);

  // Sync enabled method when modal opens
  useEffect(() => {
    if (!isCheckoutOpen) return;
    setReceipt(null);
    setSubmitError('');
    setPixQrDataUrl(null);
    if (!paymentConfig.enabledMethods[paymentMethod]) {
      setPaymentMethod(firstEnabledMethod);
    }
    if (preselectedCep && !cep) {
      setCep(formatCep(preselectedCep));
    }
    if (preselectedShippingId) {
      setSelectedShippingId(preselectedShippingId);
    }
  }, [
    isCheckoutOpen,
    firstEnabledMethod,
    paymentConfig.enabledMethods,
    paymentMethod,
    preselectedCep,
    preselectedShippingId,
    cep,
  ]);

  // Body scroll lock & Escape handler
  useEffect(() => {
    if (!isCheckoutOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCheckout();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isCheckoutOpen, closeCheckout]);

  // Resolve cart items
  const resolvedEntries = useMemo(() => {
    return items
      .map((entry) => {
        const product = CATALOG_ITEMS.find((p) => p.id === entry.productId);
        if (!product) return null;
        const logistics = resolveProductLogistics(
          product,
          productOverrides[product.id]
        );
        return {
          ...entry,
          product,
          logistics,
          lineTotal:
            logistics.price !== null ? logistics.price * entry.quantity : null,
        };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);
  }, [items, productOverrides]);

  const { hasAllPrices, subtotal } = useMemo(() => {
    let all = resolvedEntries.length > 0;
    let sum = 0;
    for (const row of resolvedEntries) {
      if (row.lineTotal === null) {
        all = false;
      } else {
        sum += row.lineTotal;
      }
    }
    return { hasAllPrices: all, subtotal: Number(sum.toFixed(2)) };
  }, [resolvedEntries]);

  const pixDiscount = useMemo(() => {
    if (
      !hasAllPrices ||
      paymentMethod !== 'pix' ||
      paymentConfig.pixDiscountPercent <= 0
    ) {
      return 0;
    }
    return Number(
      (subtotal * (paymentConfig.pixDiscountPercent / 100)).toFixed(2)
    );
  }, [hasAllPrices, paymentMethod, paymentConfig.pixDiscountPercent, subtotal]);

  const selectedShippingOption = useMemo(
    () => shippingQuotes.find((q) => q.id === selectedShippingId) ?? null,
    [shippingQuotes, selectedShippingId]
  );

  const estimatedTotal = useMemo(() => {
    if (!hasAllPrices) return null;
    const ship = selectedShippingOption ? selectedShippingOption.price : 0;
    return Number((Math.max(0, subtotal - pixDiscount) + ship).toFixed(2));
  }, [hasAllPrices, subtotal, pixDiscount, selectedShippingOption]);

  // Auto CEP + single-item freight lookup when 8 digits entered
  const cleanCep = cep.replace(/\D/g, '');
  useEffect(() => {
    if (!isCheckoutOpen || cleanCep.length !== 8) {
      setShippingQuotes([]);
      return;
    }

    let cancelled = false;
    const loadCepAndFreight = async () => {
      setCepLoading(true);
      try {
        const res = await fetch(`/api/cep/${cleanCep}`, {
          headers: { Accept: 'application/json' },
        });
        if (res.ok && !cancelled) {
          const addr = (await res.json()) as {
            street?: string;
            neighborhood?: string;
            city?: string;
            state?: string;
          };
          if (addr.street) setStreet((prev) => prev || addr.street || '');
          if (addr.neighborhood)
            setNeighborhood((prev) => prev || addr.neighborhood || '');
          if (addr.city) setCity(addr.city);
          if (addr.state) setStateUf(addr.state);
        }
      } catch {
        // user can type address manually
      } finally {
        if (!cancelled) setCepLoading(false);
      }

      // Quote shipping automatically if single cart item has complete logistics + provider active
      if (
        resolvedEntries.length === 1 &&
        providerConfigured &&
        resolvedEntries[0].logistics.hasCompleteLogistics
      ) {
        setQuotesLoading(true);
        try {
          const qRes = await fetch('/api/shipping/quote', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              productId: resolvedEntries[0].productId,
              destinationCep: cleanCep,
              quantity: resolvedEntries[0].quantity,
            }),
          });
          if (qRes.ok && !cancelled) {
            const qData = (await qRes.json()) as {
              quotes?: ShippingQuoteOption[];
            };
            const list = Array.isArray(qData.quotes) ? qData.quotes : [];
            setShippingQuotes(list);
            if (list.length > 0) {
              setSelectedShippingId((prev) => {
                if (prev && list.some((q) => q.id === prev)) return prev;
                if (
                  preselectedShippingId &&
                  list.some((q) => q.id === preselectedShippingId)
                ) {
                  return preselectedShippingId;
                }
                return list[0].id;
              });
            }
          }
        } catch {
          // optional freight lookup
        } finally {
          if (!cancelled) setQuotesLoading(false);
        }
      }
    };

    void loadCepAndFreight();
    return () => {
      cancelled = true;
    };
  }, [
    cleanCep,
    isCheckoutOpen,
    providerConfigured,
    resolvedEntries,
    preselectedShippingId,
  ]);

  // Generate local QR code image whenever Pix Copia e Cola is received
  useEffect(() => {
    const code = receipt?.payment.pixCopyPaste;
    if (!code) {
      setPixQrDataUrl(null);
      return;
    }
    if (
      receipt?.payment.pixQrBase64 &&
      /^[A-Za-z0-9+/=\s]+$/.test(receipt.payment.pixQrBase64)
    ) {
      setPixQrDataUrl(
        `data:image/png;base64,${receipt.payment.pixQrBase64.replace(/\s+/g, '')}`
      );
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(code, { width: 220, margin: 2 })
      .then((url) => {
        if (!cancelled) setPixQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPixQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [receipt]);

  if (!isCheckoutOpen) return null;

  const docValidation = validateCpfOrCnpj(cpfCnpj);

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (resolvedEntries.length === 0) {
      setSubmitError('Seu carrinho está vazio.');
      return;
    }
    if (fullName.trim().length < 3) {
      setSubmitError('Informe seu nome completo.');
      return;
    }
    if (!docValidation.valid) {
      setSubmitError('CPF ou CNPJ inválido. Confira os números digitados.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setSubmitError('Informe um e-mail válido para acompanhar seu pedido.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setSubmitError('Informe seu WhatsApp ou telefone com DDD.');
      return;
    }
    if (cleanCep.length !== 8 || !street.trim() || !number.trim() || !city.trim()) {
      setSubmitError('Preencha o endereço completo de entrega (CEP, rua, número e cidade).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          items: resolvedEntries.map((row) => ({
            productId: row.productId,
            quantity: row.quantity,
          })),
          customer: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phoneDigits,
            cpfCnpj: docValidation.digits,
          },
          shippingAddress: {
            cep: cleanCep,
            street: street.trim(),
            number: number.trim(),
            complement: complement.trim(),
            neighborhood: neighborhood.trim(),
            city: city.trim(),
            state: stateUf.trim().toUpperCase(),
          },
          paymentMethod,
          installments: paymentMethod === 'card' ? installments : 1,
          selectedShippingId: selectedShippingId || undefined,
          notes: notes.trim(),
        }),
      });

      const data = (await res.json()) as {
        order?: OrderReceipt;
        error?: string;
      };

      if (!res.ok || !data.order) {
        setSubmitError(
          data.error || 'Não foi possível concluir o pedido. Revise os dados.'
        );
        return;
      }

      setReceipt(data.order);
      setLastOrder(data.order);
      clearCart();
      showToast({
        title: `Pedido ${data.order.orderCode} registrado!`,
        description: 'Veja abaixo as instruções de pagamento.',
        variant: 'success',
      });
    } catch {
      setSubmitError('Erro de conexão ao registrar o pedido. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const safeCheckoutUrl = receipt
    ? safeExternalHttpsUrl(receipt.payment.checkoutUrl)
    : null;
  const safeBoletoUrl = receipt
    ? safeExternalHttpsUrl(receipt.payment.boletoUrl)
    : null;

  const receiptWhatsAppUrl = receipt
    ? buildConfiguredWhatsAppUrl(
        [
          `Olá! Acabei de realizar o pedido ${receipt.orderCode} no site da Clima Solar.`,
          '',
          ...receipt.items.map(
            (it) =>
              `• ${it.quantity}x ${it.name}${it.lineTotal !== null ? ` (${formatBRL(it.lineTotal)})` : ''}`
          ),
          '',
          `• Forma de pagamento: ${PAYMENT_METHOD_LABELS[receipt.payment.method].title}${receipt.payment.method === 'card' && receipt.payment.installments > 1 ? ` (${receipt.payment.installments}x)` : ''}`,
          `• Total: ${receipt.pricing.total !== null ? formatBRL(receipt.pricing.total) : 'A confirmar'}`,
          `• Entrega: ${receipt.shippingAddress.city}/${receipt.shippingAddress.state} · CEP ${formatCep(receipt.shippingAddress.cep)}`,
        ].join('\n')
      )
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#07142B]/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={closeCheckout}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[93dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#F7B519] via-[#1A4BB8] to-[#16A34A]"
          aria-hidden="true"
        />

        {/* Modal Header */}
        <div className="bg-[#0B1F42] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="checkout-modal-title"
                className="text-base sm:text-lg font-extrabold tracking-tight truncate"
              >
                {receipt
                  ? `Pedido ${receipt.orderCode} Confirmado`
                  : 'Finalizar Compra Segura — Pix, Cartão ou Boleto'}
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Valores conferidos pelo servidor · Ambiente protegido Clima Solar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCheckout}
            aria-label="Fechar checkout"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto bg-[#F4F7FB] p-4 sm:p-6">
          {receipt ? (
            /* Step 2: Verified Order Receipt & Payment Instructions */
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-8 h-8 text-[#16A34A] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        Código do seu pedido
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-xl font-extrabold text-[#0B1F42] tabular-nums">
                          {receipt.orderCode}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(receipt.orderCode);
                            showToast({
                              title: 'Código copiado!',
                              variant: 'success',
                            });
                          }}
                          className="p-1.5 rounded-lg bg-[#F4F7FB] hover:bg-slate-200 text-[#0B1F42]"
                          aria-label="Copiar código do pedido"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-lg border text-xs font-extrabold ${
                      (
                        ORDER_STATUS_META[receipt.status] ??
                        ORDER_STATUS_META.aguardando_pagamento
                      ).className
                    }`}
                  >
                    {
                      (
                        ORDER_STATUS_META[receipt.status] ??
                        ORDER_STATUS_META.aguardando_pagamento
                      ).label
                    }
                  </span>
                </div>

                {receipt.payment.gatewayNotice && (
                  <p className="text-xs sm:text-sm text-[#0B1F42] bg-[#EEF4FC] border border-[#BFDBFE] rounded-xl px-4 py-3 font-semibold leading-relaxed">
                    {receipt.payment.gatewayNotice}
                  </p>
                )}

                {/* Pix Payment Display */}
                {receipt.payment.method === 'pix' &&
                  receipt.payment.pixCopyPaste && (
                    <div className="rounded-2xl bg-[#ECFDF5] border border-[#86EFAC] p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5">
                      {pixQrDataUrl && (
                        <div className="p-2.5 bg-white rounded-xl border border-[#86EFAC] shrink-0">
                          <img
                            src={pixQrDataUrl}
                            alt={`QR Code Pix do pedido ${receipt.orderCode}`}
                            className="w-40 h-40 object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
                        <p className="text-xs font-extrabold text-[#065F46] uppercase">
                          Pix Copia e Cola
                        </p>
                        <p className="text-xs text-[#065F46] break-all font-mono bg-white/80 p-2.5 rounded-lg border border-[#A7F3D0] max-h-20 overflow-y-auto">
                          {receipt.payment.pixCopyPaste}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(
                              receipt.payment.pixCopyPaste!
                            );
                            showToast({
                              title: 'Código Pix copiado!',
                              description: 'Cole no aplicativo do seu banco.',
                              variant: 'success',
                            });
                          }}
                          className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold"
                        >
                          <Copy className="w-4 h-4" aria-hidden="true" />
                          <span>COPIAR CÓDIGO PIX</span>
                        </button>
                      </div>
                    </div>
                  )}

                {/* Card Gateway Link */}
                {safeCheckoutUrl && (
                  <a
                    href={safeCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] text-white text-sm font-extrabold shadow-md"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>
                      ABRIR PAGAMENTO SEGURO NO CARTÃO
                      {receipt.payment.installments > 1
                        ? ` (${receipt.payment.installments}x)`
                        : ''}
                    </span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}

                {/* Boleto Link & Barcode */}
                {(safeBoletoUrl || receipt.payment.boletoBarcode) && (
                  <div className="rounded-2xl bg-[#F4F7FB] border border-slate-200 p-4 space-y-3">
                    {receipt.payment.boletoBarcode && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-extrabold text-[#0B1F42]">
                          Linha digitável do Boleto
                        </p>
                        <p className="text-xs font-mono bg-white p-2.5 rounded-lg border border-slate-200 break-all text-[#0B1F42]">
                          {receipt.payment.boletoBarcode}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(
                              receipt.payment.boletoBarcode!
                            );
                            showToast({
                              title: 'Linha digitável copiada!',
                              variant: 'success',
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#0B1F42]"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copiar código de barras</span>
                        </button>
                      </div>
                    )}
                    {safeBoletoUrl && (
                      <a
                        href={safeBoletoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0B1F42] text-white text-xs font-extrabold"
                      >
                        <Barcode className="w-4 h-4" aria-hidden="true" />
                        <span>VISUALIZAR / IMPRIMIR BOLETO</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}

                {/* Order Summary */}
                <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 p-4 space-y-2 text-xs">
                  {receipt.items.map((it) => (
                    <div
                      key={it.productId}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-[#0B1F42]">
                        {it.quantity}x {it.name}
                      </span>
                      <span className="font-bold text-[#0B1F42] tabular-nums">
                        {it.lineTotal !== null
                          ? formatBRL(it.lineTotal)
                          : 'Sob consulta'}
                      </span>
                    </div>
                  ))}
                  {receipt.pricing.pixDiscount > 0 && (
                    <div className="flex items-center justify-between text-[#16A34A] font-bold tabular-nums">
                      <span>Desconto Pix</span>
                      <span>- {formatBRL(receipt.pricing.pixDiscount)}</span>
                    </div>
                  )}
                  {receipt.pricing.shippingPrice !== null && (
                    <div className="flex items-center justify-between text-slate-600 font-semibold tabular-nums">
                      <span>
                        Frete ({receipt.pricing.shippingCarrier || 'Entrega'})
                      </span>
                      <span>{formatBRL(receipt.pricing.shippingPrice)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-extrabold text-[#0B1F42] tabular-nums">
                    <span>Total do pedido</span>
                    <span>
                      {receipt.pricing.total !== null
                        ? formatBRL(receipt.pricing.total)
                        : 'A confirmar com a loja'}
                    </span>
                  </div>
                </div>

                {/* Next actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <a
                    href={receiptWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>ENVIAR COMPROVANTE NO WHATSAPP</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      closeCheckout();
                      openOrderTracker();
                    }}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F42] hover:bg-[#13387D] text-white text-xs font-extrabold"
                  >
                    <PackageCheck className="w-4 h-4 text-[#F7B519]" aria-hidden="true" />
                    <span>ACOMPANHAR PEDIDO</span>
                  </button>
                </div>
              </div>
            </div>
          ) : resolvedEntries.length === 0 ? (
            <div className="max-w-md mx-auto text-center py-12 space-y-4">
              <p className="text-base font-extrabold text-[#0B1F42]">
                Nenhum item selecionado no carrinho
              </p>
              <p className="text-xs sm:text-sm text-slate-500">
                Adicione produtos ou peças ao carrinho para finalizar sua compra no
                site.
              </p>
              <button
                type="button"
                onClick={closeCheckout}
                className="min-h-[42px] px-6 py-2 rounded-xl bg-[#0B1F42] text-white text-xs font-extrabold"
              >
                Voltar ao catálogo
              </button>
            </div>
          ) : (
            /* Step 1: Verified Checkout Form */
            <form
              onSubmit={handleSubmitOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
              <div className="lg:col-span-7 space-y-5">
                {/* 1. Customer Identification */}
                <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5">
                  <h3 className="text-sm font-extrabold text-[#0B1F42]">
                    1. Seus dados para emissão e contato
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-fullname"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Nome completo ou Razão Social *
                      </label>
                      <input
                        id="chk-fullname"
                        type="text"
                        required
                        minLength={3}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex.: Maria Aparecida Silva"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="chk-cpfcnpj"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        CPF ou CNPJ *
                      </label>
                      <input
                        id="chk-cpfcnpj"
                        type="text"
                        required
                        inputMode="numeric"
                        value={cpfCnpj}
                        onChange={(e) =>
                          setCpfCnpj(formatCpfOrCnpj(e.target.value))
                        }
                        placeholder="000.000.000-00"
                        className={`w-full min-h-[42px] px-3 rounded-xl border text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none ${
                          cpfCnpj.replace(/\D/g, '').length >= 11 &&
                          !docValidation.valid
                            ? 'border-red-400 bg-red-50/40'
                            : 'border-slate-300 focus:border-[#1A4BB8]'
                        }`}
                      />
                      {cpfCnpj.replace(/\D/g, '').length >= 11 && (
                        <p
                          className={`mt-1 text-[11px] font-bold ${
                            docValidation.valid
                              ? 'text-[#16A34A]'
                              : 'text-red-600'
                          }`}
                        >
                          {docValidation.valid
                            ? `${docValidation.type} válido`
                            : 'Confira os dígitos do CPF/CNPJ'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="chk-phone"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        WhatsApp / Telefone com DDD *
                      </label>
                      <input
                        id="chk-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(formatPhoneBr(e.target.value))}
                        placeholder="(65) 99999-9999"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-email"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        E-mail para recebimento do pedido *
                      </label>
                      <input
                        id="chk-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seuemail@exemplo.com"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>
                  </div>
                </section>

                {/* 2. Delivery Address */}
                <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#0B1F42] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#1A4BB8]" aria-hidden="true" />
                      <span>2. Endereço de entrega</span>
                    </h3>
                    {cepLoading && (
                      <span className="text-[11px] font-bold text-[#1A4BB8]">
                        Buscando CEP...
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-cep"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        CEP *
                      </label>
                      <div className="relative">
                        <input
                          id="chk-cep"
                          type="text"
                          required
                          inputMode="numeric"
                          maxLength={9}
                          value={cep}
                          onChange={(e) => setCep(formatCep(e.target.value))}
                          placeholder="78300-000"
                          className="w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8]"
                        />
                        <Search
                          className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="chk-street"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Rua / Avenida *
                      </label>
                      <input
                        id="chk-street"
                        type="text"
                        required
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="Nome da rua ou avenida"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-number"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Número *
                      </label>
                      <input
                        id="chk-number"
                        type="text"
                        required
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        placeholder="Ex.: 120"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="chk-complement"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Complemento (opcional)
                      </label>
                      <input
                        id="chk-complement"
                        type="text"
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        placeholder="Galpão, sala, bloco..."
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor="chk-neighborhood"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Bairro
                      </label>
                      <input
                        id="chk-neighborhood"
                        type="text"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        placeholder="Bairro"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="chk-city"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Cidade *
                      </label>
                      <input
                        id="chk-city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Cidade"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                      />
                    </div>

                    <div className="sm:col-span-1">
                      <label
                        htmlFor="chk-state"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        UF *
                      </label>
                      <select
                        id="chk-state"
                        value={stateUf}
                        onChange={(e) => setStateUf(e.target.value)}
                        className="w-full min-h-[42px] px-2 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1F42] bg-white focus:outline-none focus:border-[#1A4BB8]"
                      >
                        {BR_STATES.map((uf) => (
                          <option key={uf} value={uf}>
                            {uf}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Single-item Freight Options */}
                  {quotesLoading && (
                    <p className="text-xs font-semibold text-[#1A4BB8]">
                      Calculando transportadoras disponíveis para este CEP...
                    </p>
                  )}

                  {shippingQuotes.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-extrabold text-[#0B1F42] flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-[#1A4BB8]" aria-hidden="true" />
                        <span>Opções de envio disponíveis</span>
                      </p>
                      <div className="space-y-2">
                        {shippingQuotes.map((q) => {
                          const checked = selectedShippingId === q.id;
                          return (
                            <label
                              key={q.id}
                              className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer text-xs transition-colors ${
                                checked
                                  ? 'bg-[#EEF4FC] border-[#1A4BB8]'
                                  : 'bg-[#F4F7FB] border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="radio"
                                  name="checkout-shipping"
                                  checked={checked}
                                  onChange={() => setSelectedShippingId(q.id)}
                                />
                                <span className="min-w-0">
                                  <span className="block font-extrabold text-[#0B1F42] truncate">
                                    {q.carrier} · {q.service}
                                  </span>
                                  {q.deliveryDays && (
                                    <span className="text-[11px] text-slate-500 tabular-nums">
                                      Prazo estimado: {q.deliveryDays} dia(s) útil(eis)
                                    </span>
                                  )}
                                </span>
                              </span>
                              <span className="font-extrabold text-[#0B1F42] tabular-nums shrink-0">
                                {formatBRL(q.price)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                {/* 3. Payment Method Selection */}
                <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5">
                  <h3 className="text-sm font-extrabold text-[#0B1F42]">
                    3. Escolha a forma de pagamento
                  </h3>

                  <div className="space-y-2.5">
                    {paymentConfig.enabledMethods.pix && (
                      <label
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentMethod === 'pix'
                            ? 'bg-[#ECFDF5] border-[#16A34A]'
                            : 'bg-[#F4F7FB] border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment-method"
                          checked={paymentMethod === 'pix'}
                          onChange={() => setPaymentMethod('pix')}
                          className="mt-1"
                        />
                        <QrCode
                          className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#0B1F42]">
                              {PAYMENT_METHOD_LABELS.pix.title}
                            </span>
                            {paymentConfig.pixDiscountPercent > 0 && (
                              <span className="text-xs font-extrabold text-[#16A34A] tabular-nums">
                                {paymentConfig.pixDiscountPercent}% de desconto
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {PAYMENT_METHOD_LABELS.pix.subtitle}
                          </p>
                        </div>
                      </label>
                    )}

                    {paymentConfig.enabledMethods.card && (
                      <div
                        className={`rounded-xl border transition-colors ${
                          paymentMethod === 'card'
                            ? 'bg-[#EEF4FC] border-[#1A4BB8]'
                            : 'bg-[#F4F7FB] border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <label className="flex items-start gap-3 p-3.5 cursor-pointer">
                          <input
                            type="radio"
                            name="payment-method"
                            checked={paymentMethod === 'card'}
                            onChange={() => setPaymentMethod('card')}
                            className="mt-1"
                          />
                          <CreditCard
                            className="w-5 h-5 text-[#1A4BB8] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-[#0B1F42]">
                                {PAYMENT_METHOD_LABELS.card.title}
                              </span>
                              <span className="text-xs font-bold text-[#1A4BB8] tabular-nums">
                                Até {paymentConfig.maxInstallments}x
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {PAYMENT_METHOD_LABELS.card.subtitle}
                            </p>
                          </div>
                        </label>

                        {paymentMethod === 'card' && (
                          <div className="px-4 pb-3.5 pt-1 border-t border-slate-200/70">
                            <label
                              htmlFor="chk-installments"
                              className="block text-[11px] font-bold text-[#0B1F42] mb-1"
                            >
                              Parcelamento desejado
                            </label>
                            <select
                              id="chk-installments"
                              value={installments}
                              onChange={(e) =>
                                setInstallments(Number(e.target.value) || 1)
                              }
                              className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#0B1F42]"
                            >
                              {Array.from(
                                { length: paymentConfig.maxInstallments },
                                (_, i) => i + 1
                              ).map((n) => (
                                <option key={n} value={n}>
                                  {n}x
                                  {estimatedTotal !== null
                                    ? ` de ${formatBRL(estimatedTotal / n)}`
                                    : ''}
                                  {n === 1 ? ' (à vista / débito)' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )}

                    {paymentConfig.enabledMethods.boleto && (
                      <label
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentMethod === 'boleto'
                            ? 'bg-[#FFFDF5] border-[#F7B519]'
                            : 'bg-[#F4F7FB] border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment-method"
                          checked={paymentMethod === 'boleto'}
                          onChange={() => setPaymentMethod('boleto')}
                          className="mt-1"
                        />
                        <Barcode
                          className="w-5 h-5 text-[#0B1F42] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-extrabold text-[#0B1F42]">
                            {PAYMENT_METHOD_LABELS.boleto.title}
                          </span>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {PAYMENT_METHOD_LABELS.boleto.subtitle}
                          </p>
                        </div>
                      </label>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="chk-notes"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Observações do pedido (voltagem, referência da peça, etc.)
                    </label>
                    <input
                      id="chk-notes"
                      type="text"
                      maxLength={300}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex.: Preciso de 220V ou confirmar medida antes do envio"
                      className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                    />
                  </div>
                </section>
              </div>

              {/* Right Column: Order Summary */}
              <aside className="lg:col-span-5 lg:sticky lg:top-0 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
                <h3 className="text-sm font-extrabold text-[#0B1F42] pb-2.5 border-b border-slate-100">
                  Resumo do Pedido
                </h3>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {resolvedEntries.map((row) => (
                    <div
                      key={row.productId}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-700 font-semibold leading-snug">
                        <strong className="text-[#0B1F42] tabular-nums">
                          {row.quantity}x
                        </strong>{' '}
                        {row.product.name}
                      </span>
                      <span className="font-extrabold text-[#0B1F42] tabular-nums shrink-0">
                        {row.lineTotal !== null
                          ? formatBRL(row.lineTotal)
                          : 'Sob consulta'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600 tabular-nums">
                    <span>Subtotal</span>
                    <span className="font-bold text-[#0B1F42]">
                      {hasAllPrices ? formatBRL(subtotal) : 'Sob consulta'}
                    </span>
                  </div>

                  {pixDiscount > 0 && (
                    <div className="flex items-center justify-between text-[#16A34A] font-bold tabular-nums">
                      <span>Desconto Pix ({paymentConfig.pixDiscountPercent}%)</span>
                      <span>- {formatBRL(pixDiscount)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-slate-600 tabular-nums">
                    <span>Frete</span>
                    <span className="font-bold text-[#0B1F42]">
                      {selectedShippingOption
                        ? formatBRL(selectedShippingOption.price)
                        : 'A confirmar com a loja'}
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-base font-extrabold text-[#0B1F42] tabular-nums">
                    <span>Total</span>
                    <span>
                      {estimatedTotal !== null
                        ? formatBRL(estimatedTotal)
                        : 'Confirmação de valor'}
                    </span>
                  </div>
                </div>

                {!hasAllPrices && (
                  <p className="text-[11px] text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl p-3 leading-snug">
                    Este pedido inclui item com preço sob consulta. Ao confirmar,
                    seu pedido é registrado com código de acompanhamento e nossa
                    equipe envia o valor exato para pagamento em{' '}
                    {PAYMENT_METHOD_LABELS[paymentMethod].title}.
                  </p>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'PROCESSANDO PEDIDO...'
                      : 'CONFIRMAR PEDIDO E PAGAR'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <p className="text-[11px] text-slate-500 text-center leading-snug">
                  Proteção anti-fraude ativa: preços, CPF/CNPJ e forma de
                  pagamento são validados no servidor antes da emissão.
                </p>
              </aside>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
