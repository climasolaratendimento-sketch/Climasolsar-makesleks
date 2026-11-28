import { useState, useEffect, useMemo } from 'react';
import { X, Check, Minus, Plus, ExternalLink, ShieldCheck, ShoppingBag } from 'lucide-react';
import { CatalogItem } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { useCart } from '../context/CartContext';
import { useToast } from './ToastProvider';
import {
  buildWhatsAppPurchaseMessage,
  formatBRL,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { Product360Viewer } from './Product360Viewer';
import { WhatsAppIcon } from './WhatsAppIcon';
import { AvailabilityBadge } from './ProductCard';
import {
  ShippingCalculator,
  type CepAddressInfo,
  type ShippingQuoteOption,
} from './ShippingCalculator';

interface ProductDetailModalProps {
  item: CatalogItem;
  onClose: () => void;
  onOpenProductPage?: (itemId: string) => void;
}

export function ProductDetailModal({
  item,
  onClose,
  onOpenProductPage,
}: ProductDetailModalProps) {
  const { productOverrides, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [cep, setCep] = useState('');
  const [resolvedAddress, setResolvedAddress] = useState<CepAddressInfo | null>(
    null
  );
  const [selectedQuote, setSelectedQuote] =
    useState<ShippingQuoteOption | null>(null);

  useEffect(() => {
    setQuantity(1);
    setResolvedAddress(null);
    setSelectedQuote(null);
  }, [item.id]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const logistics = useMemo(
    () => resolveProductLogistics(item, productOverrides[item.id]),
    [item, productOverrides]
  );

  const whatsappUrl = buildConfiguredWhatsAppUrl(
    buildWhatsAppPurchaseMessage({
      item,
      logistics,
      quantity,
      cep,
      city: resolvedAddress?.city,
      state: resolvedAddress?.state,
      shippingOption: selectedQuote,
    })
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B1F42]/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-item-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#FBFDFF] rounded-2xl border border-[#C2D3E8] shadow-2xl overflow-y-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#F7B519] via-[#FFCA3A] to-[#1A4BB8]"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes do produto"
          className="sticky md:absolute top-3 right-3 ml-auto mr-3 md:mr-0 mt-2 md:mt-1 z-30 w-11 h-11 rounded-full bg-[#FFF4CC] hover:bg-[#F7B519] text-[#0B1F42] border border-[#E5AD1B] shadow-md flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 items-start">
          {/* Left Column: 360° Interactive Studio or High-Res Photo */}
          <div className="md:col-span-6 md:sticky md:top-0 bg-[#F2F6FC] border-b md:border-b-0 md:border-r border-[#D4E0EE]">
            {item.angles && item.angles.length > 1 ? (
              <Product360Viewer
                key={item.id}
                angles={item.angles}
                productName={item.name}
                variant="modal"
                priority
              />
            ) : (
              <div
                className={`relative aspect-[4/3] md:aspect-[1/1] max-h-[260px] md:max-h-[420px] w-full ${
                  item.imageFit === 'contain'
                    ? 'bg-gradient-to-b from-[#EDF4FC] via-[#FBFDFF] to-[#F3EFFE]/60'
                    : 'bg-[#E6EFFA]'
                }`}
              >
                <SafeImage
                  src={item.image}
                  alt={item.imageAlt}
                  priority
                  className={
                    item.imageFit === 'contain'
                      ? 'w-full h-full object-contain p-5'
                      : 'w-full h-full object-cover object-center'
                  }
                  fallbackTitle={item.name}
                  fallbackSubtitle={item.imagePlaceholderHint}
                />
              </div>
            )}
          </div>

          {/* Right Column: Specifications + Freight + WhatsApp Purchase */}
          <div className="md:col-span-6 p-5 sm:p-6 md:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 md:pr-10">
              <p className="text-xs font-bold text-[#1A4BB8] tracking-wide">
                {item.categoryLabel} · {item.subcategory}
              </p>
              <AvailabilityBadge status={item.availability} />
            </div>

            <h2
              id="modal-item-title"
              className="text-xl sm:text-2xl font-extrabold text-[#0B1F42] leading-snug break-words"
            >
              {item.name}
            </h2>

            <p className="text-sm text-[#384B65] leading-relaxed">
              {item.detailedDescription}
            </p>

            {/* Price & Quantity Bar */}
            <div className="p-3.5 rounded-xl bg-[#FFFDF5] border border-[#F7B519] flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="block text-[10px] font-extrabold text-[#B45309] uppercase">
                  Preço anunciado {logistics.code ? `· Cód. ${logistics.code}` : ''}
                </span>
                <span className="text-lg font-extrabold text-[#0B1F42] tabular-nums">
                  {logistics.price !== null
                    ? formatBRL(logistics.price)
                    : 'Sob consulta pelo WhatsApp'}
                </span>
              </div>

              <div className="inline-flex items-center rounded-lg border border-[#C2D3E8] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                  className="w-8 h-9 flex items-center justify-center text-[#0B1F42] hover:bg-[#EEF4FC]"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="w-9 text-center text-xs font-extrabold text-[#0B1F42] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label="Aumentar quantidade"
                  className="w-8 h-9 flex items-center justify-center text-[#0B1F42] hover:bg-[#EEF4FC]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Integrated Freight Calculator */}
            <ShippingCalculator
              compact
              item={item}
              logistics={logistics}
              quantity={quantity}
              cep={cep}
              onCepChange={(nextCep) => {
                setCep(nextCep);
                if (nextCep.length < 8) {
                  setResolvedAddress(null);
                  setSelectedQuote(null);
                }
              }}
              selectedQuoteId={selectedQuote?.id ?? null}
              onQuoteResolved={(addr, _quotes, chosen) => {
                setResolvedAddress(addr);
                setSelectedQuote(chosen);
              }}
            />

            {/* Technical Specifications Table */}
            {(item.brand ||
              item.model ||
              item.power ||
              item.voltage ||
              (item.specs && item.specs.length > 0)) && (
              <div className="rounded-xl bg-[#FFFDF5] border border-[#EED58B] overflow-hidden">
                <div className="px-4 py-2 border-b border-[#EED58B] bg-[#FFF4CC]">
                  <p className="text-xs font-extrabold text-[#0B1F42]">
                    Especificações do produto
                  </p>
                </div>
                <dl className="divide-y divide-[#D4E0EE] text-xs sm:text-sm">
                  {item.brand && (
                    <div className="px-4 py-2 flex justify-between gap-4">
                      <dt className="text-[#52647C] font-medium shrink-0">Marca</dt>
                      <dd className="text-[#0B1F42] font-bold text-right break-words">
                        {item.brand}
                      </dd>
                    </div>
                  )}
                  {item.model && (
                    <div className="px-4 py-2 flex justify-between gap-4">
                      <dt className="text-[#52647C] font-medium shrink-0">Modelo</dt>
                      <dd className="text-[#0B1F42] font-bold text-right break-words">
                        {item.model}
                      </dd>
                    </div>
                  )}
                  {item.power && (
                    <div className="px-4 py-2 flex justify-between gap-4">
                      <dt className="text-[#52647C] font-medium shrink-0">Potência</dt>
                      <dd className="text-[#0B1F42] font-bold text-right tabular-nums">
                        {item.power}
                      </dd>
                    </div>
                  )}
                  {item.voltage && (
                    <div className="px-4 py-2 flex justify-between gap-4">
                      <dt className="text-[#52647C] font-medium shrink-0">Voltagem</dt>
                      <dd className="text-[#0B1F42] font-bold text-right tabular-nums">
                        {item.voltage}
                      </dd>
                    </div>
                  )}
                  {item.specs?.map((spec) => (
                    <div
                      key={`${spec.label}-${spec.value}`}
                      className="px-4 py-2 flex justify-between gap-4"
                    >
                      <dt className="text-[#52647C] font-medium shrink-0">
                        {spec.label}
                      </dt>
                      <dd className="text-[#0B1F42] font-bold text-right tabular-nums break-words">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Highlights */}
            <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1.5">
              <p className="text-xs font-extrabold text-[#064E3B]">Destaques</p>
              {item.highlights.map((hl) => (
                <div key={hl} className="flex items-start gap-2 text-xs sm:text-sm text-[#065F46]">
                  <Check
                    className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{hl}</span>
                </div>
              ))}
            </div>

            <div className="pt-1 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  addItem(item, quantity, {
                    openCheckoutNow: true,
                    shippingId: selectedQuote?.id ?? null,
                    cep,
                  });
                }}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#1A4BB8] hover:bg-[#12378C] text-white text-xs sm:text-sm font-extrabold tracking-wide transition-colors shadow-sm"
              >
                <ShieldCheck className="w-4 h-4 text-[#F7B519] shrink-0" aria-hidden="true" />
                <span>COMPRAR NO SITE (PIX, CARTÃO OU BOLETO)</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    addItem(item, quantity, {
                      openCartDrawer: true,
                      shippingId: selectedQuote?.id ?? null,
                      cep,
                    });
                    showToast({
                      title: 'Adicionado ao carrinho!',
                      description: `${quantity}x ${item.name}`,
                      variant: 'success',
                    });
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-[12px] bg-[#FFF4CC] hover:bg-[#F7B519] border border-[#E5AD1B] text-[#0B1F42] text-xs font-extrabold transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-[#1A4BB8] shrink-0" aria-hidden="true" />
                  <span>ADICIONAR AO CARRINHO</span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold tracking-wide transition-colors shadow-[0_4px_14px_rgba(22,163,74,0.28)]"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>COMPRAR PELO WHATSAPP</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {onOpenProductPage && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProductPage(item.id);
                    }}
                    className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#FFF4CC] hover:bg-[#FFE699] border border-[#E5AD1B] text-xs font-extrabold text-[#0B1F42]"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#1A4BB8]" />
                    <span>Abrir página completa do produto</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-5 py-2 rounded-[12px] bg-[#EEF4FC] hover:bg-[#DCE8F8] border border-[#C2D3E8] text-xs font-bold text-[#0B1F42] transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

