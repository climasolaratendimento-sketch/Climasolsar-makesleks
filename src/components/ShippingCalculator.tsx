import { useEffect, useState, type FormEvent } from 'react';
import {
  Truck,
  MapPin,
  Loader2,
  AlertTriangle,
  Package,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import type { CatalogItem } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import {
  formatBRL,
  formatCep,
  type ResolvedProductLogistics,
  type ShippingQuoteOption,
} from '../utils/productLogistics';

export type { ShippingQuoteOption };

export interface CepAddressInfo {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

interface ShippingQuoteApiResponse {
  configured?: boolean;
  provider?: string;
  address?: CepAddressInfo;
  logistics?: ResolvedProductLogistics;
  missingLogistics?: boolean;
  quotes?: ShippingQuoteOption[];
  message?: string;
  error?: string;
}

interface ShippingCalculatorProps {
  item: CatalogItem;
  logistics: ResolvedProductLogistics;
  quantity: number;
  cep: string;
  onCepChange: (nextCepDigits: string) => void;
  selectedQuoteId: string | null;
  onQuoteResolved: (
    address: CepAddressInfo | null,
    quotes: ShippingQuoteOption[],
    selectedQuote: ShippingQuoteOption | null
  ) => void;
  compact?: boolean;
}

export function ShippingCalculator({
  item,
  logistics,
  quantity,
  cep,
  onCepChange,
  selectedQuoteId,
  onQuoteResolved,
  compact = false,
}: ShippingCalculatorProps) {
  const { originCepFormatted } = useStoreConfig();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [address, setAddress] = useState<CepAddressInfo | null>(null);
  const [quotes, setQuotes] = useState<ShippingQuoteOption[]>([]);
  const [quotedKey, setQuotedKey] = useState('');

  const cleanCep = cep.replace(/\D/g, '').slice(0, 8);
  const currentKey = `${item.id}:${quantity}:${cleanCep}`;

  // Clear stale quotes if quantity or product changes after a calculation
  useEffect(() => {
    if (quotes.length > 0 && quotedKey && quotedKey !== currentKey) {
      setQuotes([]);
      setNoticeMsg('Quantidade ou CEP alterado — clique em CALCULAR FRETE para atualizar os valores.');
      onQuoteResolved(address, [], null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey]);

  const handleCalculate = async (e?: FormEvent) => {
    e?.preventDefault();
    if (cleanCep.length !== 8) {
      setErrorMsg('Informe um CEP válido com 8 dígitos (ex.: 78300-000).');
      setNoticeMsg('');
      setAddress(null);
      setQuotes([]);
      onQuoteResolved(null, [], null);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setNoticeMsg('');

    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          productId: item.id,
          destinationCep: cleanCep,
          quantity,
        }),
      });

      const data = (await res.json()) as ShippingQuoteApiResponse;

      if (!res.ok) {
        setErrorMsg(
          data.error ||
            'Não foi possível consultar o CEP informado. Verifique e tente novamente.'
        );
        setAddress(data.address ?? null);
        setQuotes([]);
        onQuoteResolved(data.address ?? null, [], null);
        return;
      }

      const resolvedAddress = data.address ?? null;
      const resolvedQuotes = Array.isArray(data.quotes) ? data.quotes : [];

      setAddress(resolvedAddress);
      setQuotes(resolvedQuotes);
      setQuotedKey(currentKey);

      if (resolvedQuotes.length > 0) {
        const first = resolvedQuotes[0];
        setNoticeMsg('');
        onQuoteResolved(resolvedAddress, resolvedQuotes, first);
      } else {
        setNoticeMsg(
          data.message ||
            'Não encontramos opções automáticas de entrega para este CEP. Entre em contato pelo WhatsApp para consultar outras possibilidades.'
        );
        onQuoteResolved(resolvedAddress, [], null);
      }
    } catch {
      setErrorMsg(
        'Falha temporária na consulta do frete. Você pode confirmar o envio diretamente pelo WhatsApp.'
      );
      setAddress(null);
      setQuotes([]);
      onQuoteResolved(null, [], null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-[#B5C9E2] bg-gradient-to-br from-[#EDF3FC] via-[#F5F9FF] to-[#FFF9E6] overflow-hidden shadow-xs">
      {/* Dark Navy Header Strip */}
      <div className="px-4 py-3 bg-gradient-to-r from-[#0B1F42] via-[#13387D] to-[#1A4BB8] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-xs sm:text-[13px] font-extrabold tracking-wide leading-tight uppercase text-white">
              CALCULE O FRETE E O PRAZO DE ENTREGA
            </h3>
            <p className="text-[11px] font-medium text-[#FFE28A]">
              Saída: Tangará da Serra – MT (CEP {originCepFormatted})
            </p>
          </div>
        </div>
      </div>

      <div className={compact ? 'p-4' : 'p-4 sm:p-5'}>
        {/* Real Registered Product Logistics Summary */}
        <div className="mb-3 px-3 py-2 rounded-xl bg-white/95 border border-[#D4E0EE] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#384B65]">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#0B1F42]">
            <Package className="w-3.5 h-3.5 text-[#1A4BB8]" aria-hidden="true" />
            <span>Dados logísticos reais:</span>
          </span>
          {logistics.weightKg && logistics.dimensionsCm ? (
            <span className="tabular-nums font-semibold">
              Peso unitário:{' '}
              <strong className="text-[#0B1F42]">{logistics.weightKg} kg</strong> ·
              Medidas:{' '}
              <strong className="text-[#0B1F42]">
                {logistics.dimensionsCm.heightCm} × {logistics.dimensionsCm.widthCm} ×{' '}
                {logistics.dimensionsCm.lengthCm} cm
              </strong>
            </span>
          ) : (
            <span className="font-semibold text-[#9A3412]">
              Peso/dimensões ainda não cadastrados para cotação automática — solicite no WhatsApp.
            </span>
          )}
        </div>

        {/* CEP Input + Submit */}
        <form
          onSubmit={handleCalculate}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <label htmlFor={`cep-input-${item.id}`} className="sr-only">
              CEP de entrega
            </label>
            <MapPin
              className="w-4 h-4 text-[#1A4BB8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={`cep-input-${item.id}`}
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={9}
              value={formatCep(cleanCep)}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
                onCepChange(digits);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Digite seu CEP (00000-000)"
              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-[#B5C9E2] bg-white text-base sm:text-sm font-semibold text-[#0B1F42] placeholder:text-[#52647C] placeholder:font-normal focus:outline-none focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/20 tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] disabled:opacity-70 border border-[#D99B0E] text-[#0B1F42] text-xs font-extrabold tracking-wide whitespace-nowrap transition-colors shadow-xs"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>CONSULTANDO...</span>
              </>
            ) : (
              <span>CALCULAR FRETE</span>
            )}
          </button>
        </form>

        {/* Loading Status Message */}
        {loading && (
          <p
            role="status"
            className="mt-3 text-xs font-semibold text-[#1A4BB8] flex items-center gap-2"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>
              Localizando cidade/UF pelo CEP e consultando transportadoras disponíveis...
            </span>
          </p>
        )}

        {/* Error Message */}
        {errorMsg && !loading && (
          <div
            role="alert"
            className="mt-3 p-3 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] text-xs font-semibold text-[#7C2D12] flex items-start gap-2"
          >
            <AlertTriangle
              className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Resolved Address from Real CEP API */}
        {address && !loading && (
          <div className="mt-3 p-3 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] text-xs text-[#064E3B] flex items-start gap-2">
            <CheckCircle2
              className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-extrabold">
                Destino: {address.city} – {address.state} (CEP {formatCep(address.cep)})
              </p>
              {(address.street || address.neighborhood) && (
                <p className="text-[#065F46] mt-0.5 truncate">
                  {[address.street, address.neighborhood].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Delivery Options Returned by Real Freight Provider */}
        {quotes.length > 0 && !loading && (
          <div
            className="mt-3 space-y-2"
            role="radiogroup"
            aria-label="Opções de entrega"
          >
            <p className="text-xs font-extrabold text-[#0B1F42]">
              Transportadoras disponíveis ({quantity}{' '}
              {quantity === 1 ? 'unidade' : 'unidades'}):
            </p>

            {quotes.map((q) => {
              const isSelected = q.id === selectedQuoteId;
              return (
                <button
                  key={q.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onQuoteResolved(address, quotes, q)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-white border-[#1A4BB8] ring-2 ring-[#1A4BB8]/25 shadow-xs'
                      : 'bg-white/85 hover:bg-white border-[#C2D3E8]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold text-[#0B1F42] truncate">
                        {q.carrier} · {q.service}
                      </p>
                      {q.isCheapest && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#16A34A] text-white text-[10px] font-extrabold shrink-0">
                          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Mais econômico</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[#52647C] mt-0.5">
                      {q.deliveryDays && q.deliveryDays > 0
                        ? `Prazo estimado: ${q.deliveryDays} dia(s) útil(eis)`
                        : 'Prazo a confirmar na postagem'}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[#16A34A] tabular-nums whitespace-nowrap shrink-0">
                    {formatBRL(q.price)}
                  </span>
                </button>
              );
            })}

            <p className="text-[10px] text-[#52647C]">
              * Valores e prazos são estimativas oficiais da transportadora, sujeitas à conferência final no WhatsApp.
            </p>
          </div>
        )}

        {/* Honest Notice When No Automated Quotes Are Available */}
        {noticeMsg && !loading && !errorMsg && (
          <div className="mt-3 p-3 rounded-xl bg-[#FFF4CC] border border-[#E5AD1B] text-xs text-[#0B1F42]">
            <p className="font-bold leading-relaxed">{noticeMsg}</p>
            <p className="mt-1 text-[11px] text-[#384B65]">
              Ao clicar em <strong>COMPRAR PELO WHATSAPP</strong>, seu CEP e a cidade localizada já vão preenchidos na mensagem para agilizar o atendimento.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
