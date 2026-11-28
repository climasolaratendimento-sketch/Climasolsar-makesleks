import { useEffect, useState, type FormEvent } from 'react';
import {
  X,
  Search,
  ShieldCheck,
  ExternalLink,
  Copy,
  CheckCircle2,
  PackageCheck,
} from 'lucide-react';
import { useCart, type OrderReceipt } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreConfigContext';
import { formatBRL, formatCep } from '../utils/productLogistics';
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  safeExternalHttpsUrl,
} from '../utils/paymentUtils';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';

export function OrderTrackerModal() {
  const { isOrderTrackerOpen, closeOrderTracker, lastOrder } = useCart();
  const { buildConfiguredWhatsAppUrl } = useStoreConfig();
  const { showToast } = useToast();

  const [codeInput, setCodeInput] = useState('');
  const [doc4Input, setDoc4Input] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [foundOrder, setFoundOrder] = useState<OrderReceipt | null>(null);

  useEffect(() => {
    if (!isOrderTrackerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (window.location.hash.startsWith('#pedido/')) {
      const hashCode = window.location.hash.slice('#pedido/'.length).trim().toUpperCase();
      if (hashCode) setCodeInput(hashCode);
    } else if (lastOrder && !foundOrder) {
      setCodeInput(lastOrder.orderCode);
      setFoundOrder(lastOrder);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOrderTracker();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOrderTrackerOpen, closeOrderTracker, lastOrder, foundOrder]);

  if (!isOrderTrackerOpen) return null;

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = codeInput.trim().toUpperCase();
    const cleanDoc4 = doc4Input.replace(/\D/g, '').slice(-4);
    if (!cleanCode || cleanDoc4.length !== 4) {
      setError('Informe o código do pedido e os 4 últimos dígitos do CPF/CNPJ.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/orders/lookup?code=${encodeURIComponent(cleanCode)}&doc4=${encodeURIComponent(cleanDoc4)}`,
        { headers: { Accept: 'application/json' } }
      );
      const data = (await res.json()) as {
        order?: OrderReceipt;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setFoundOrder(null);
        setError(data.error || 'Pedido não encontrado.');
      } else {
        setFoundOrder(data.order);
      }
    } catch {
      setError('Falha ao consultar pedido no servidor.');
    } finally {
      setLoading(false);
    }
  };

  const statusMeta = foundOrder
    ? ORDER_STATUS_META[foundOrder.status] ?? ORDER_STATUS_META.aguardando_pagamento
    : null;
  const safeCheckoutUrl = foundOrder
    ? safeExternalHttpsUrl(foundOrder.payment.checkoutUrl)
    : null;
  const safeBoletoUrl = foundOrder
    ? safeExternalHttpsUrl(foundOrder.payment.boletoUrl)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#07142B]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-tracker-title"
      onClick={closeOrderTracker}
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B1F42] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center">
              <PackageCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="order-tracker-title" className="text-base font-extrabold">
                Acompanhar Pedido no Site
              </h2>
              <p className="text-xs text-slate-300">
                Consulta protegida por código do pedido e CPF/CNPJ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeOrderTracker}
            aria-label="Fechar consulta de pedido"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto bg-[#F4F7FB] space-y-5">
          <form
            onSubmit={handleLookup}
            className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="lookup-order-code"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Código do pedido
                </label>
                <input
                  id="lookup-order-code"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Ex.: CS-20261128-A1B2"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
                />
              </div>
              <div>
                <label
                  htmlFor="lookup-order-doc4"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  4 últimos dígitos do CPF/CNPJ
                </label>
                <input
                  id="lookup-order-doc4"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={doc4Input}
                  onChange={(e) =>
                    setDoc4Input(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="Ex.: 0001"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:border-[#1A4BB8]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] text-white text-xs font-extrabold transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? 'CONSULTANDO...' : 'CONSULTAR PEDIDO'}</span>
            </button>
          </form>

          {foundOrder && statusMeta && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Pedido Verificado
                  </p>
                  <p className="text-base font-extrabold text-[#0B1F42] tabular-nums">
                    {foundOrder.orderCode}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-lg border text-xs font-extrabold ${statusMeta.className}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-700">
                <p>
                  <strong>Cliente:</strong> {foundOrder.customer.fullName} (
                  {foundOrder.customer.documentMasked})
                </p>
                <p>
                  <strong>Entrega:</strong> {foundOrder.shippingAddress.street},{' '}
                  {foundOrder.shippingAddress.number} –{' '}
                  {foundOrder.shippingAddress.city}/
                  {foundOrder.shippingAddress.state} (CEP{' '}
                  {formatCep(foundOrder.shippingAddress.cep)})
                </p>
                <p>
                  <strong>Pagamento:</strong>{' '}
                  {PAYMENT_METHOD_LABELS[foundOrder.payment.method].title}
                  {foundOrder.payment.method === 'card' &&
                  foundOrder.payment.installments > 1
                    ? ` (${foundOrder.payment.installments}x)`
                    : ''}
                </p>
              </div>

              <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 p-3 space-y-1.5 text-xs">
                {foundOrder.items.map((it) => (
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
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-extrabold text-[#0B1F42] tabular-nums">
                  <span>Total</span>
                  <span>
                    {foundOrder.pricing.total !== null
                      ? formatBRL(foundOrder.pricing.total)
                      : 'A confirmar com a loja'}
                  </span>
                </div>
              </div>

              {foundOrder.payment.pixCopyPaste && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(
                      foundOrder.payment.pixCopyPaste!
                    );
                    showToast({
                      title: 'Código Pix copiado!',
                      variant: 'success',
                    });
                  }}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] text-[#065F46] text-xs font-extrabold"
                >
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copiar código Pix Copia e Cola</span>
                </button>
              )}

              {safeCheckoutUrl && (
                <a
                  href={safeCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A4BB8] text-white text-xs font-extrabold"
                >
                  <span>Abrir link de pagamento seguro</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}

              {safeBoletoUrl && (
                <a
                  href={safeBoletoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F42] text-white text-xs font-extrabold"
                >
                  <span>Visualizar Boleto Bancário</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  <span>Dados protegidos</span>
                </span>
                <a
                  href={buildConfiguredWhatsAppUrl(
                    `Olá! Gostaria de verificar o status do meu pedido ${foundOrder.orderCode}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-extrabold text-[#16A34A] hover:underline"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  <span>Falar no WhatsApp</span>
                </a>
              </div>
            </div>
          )}

          {!foundOrder && !lastOrder && (
            <div className="flex items-center gap-2 text-xs text-slate-500 justify-center">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              <span>
                Após finalizar uma compra no site, seu código aparece na hora.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
