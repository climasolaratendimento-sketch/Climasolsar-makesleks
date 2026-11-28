import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Eye,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  Tag,
  ShoppingBag,
  QrCode,
  CreditCard,
  Barcode,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  CATEGORY_SECTIONS,
  type CatalogItem,
  type CategoryId,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { useCart } from '../context/CartContext';
import {
  buildWhatsAppPurchaseMessage,
  formatBRL,
  getProductSiteUrl,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { copyTextToClipboard } from '../utils/whatsapp';
import { AvailabilityBadge } from './ProductCard';
import { Product360Viewer } from './Product360Viewer';
import { SafeImage } from './SafeImage';
import {
  ShippingCalculator,
  type CepAddressInfo,
  type ShippingQuoteOption,
} from './ShippingCalculator';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';
import { StoreTrustBar } from './StoreTrustBar';

interface ProductPageViewProps {
  item: CatalogItem;
  onSelectCategory: (category: CategoryId | 'todos') => void;
  onSelectProduct: (itemId: string) => void;
}

export function ProductPageView({
  item,
  onSelectCategory,
  onSelectProduct,
}: ProductPageViewProps) {
  const {
    productOverrides,
    paymentConfig,
    buildConfiguredWhatsAppUrl,
    whatsappDisplay,
  } = useStoreConfig();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [quantity, setQuantity] = useState(1);
  const [cep, setCep] = useState('');
  const [resolvedAddress, setResolvedAddress] = useState<CepAddressInfo | null>(
    null
  );
  const [selectedQuote, setSelectedQuote] =
    useState<ShippingQuoteOption | null>(null);
  const [showMessagePreview, setShowMessagePreview] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setResolvedAddress(null);
    setSelectedQuote(null);
    setShowMessagePreview(false);
  }, [item.id]);

  const logistics = useMemo(
    () => resolveProductLogistics(item, productOverrides[item.id]),
    [item, productOverrides]
  );

  const categoryMeta = useMemo(
    () => CATEGORY_SECTIONS.find((c) => c.id === item.categoryId) ?? null,
    [item.categoryId]
  );

  const relatedItems = useMemo(
    () =>
      CATALOG_ITEMS.filter(
        (other) => other.categoryId === item.categoryId && other.id !== item.id
      ).slice(0, 3),
    [item.categoryId, item.id]
  );

  const productUrl = getProductSiteUrl(item.id);

  const whatsappMessage = useMemo(
    () =>
      buildWhatsAppPurchaseMessage({
        item,
        logistics,
        quantity,
        cep,
        city: resolvedAddress?.city,
        state: resolvedAddress?.state,
        shippingOption: selectedQuote,
        productUrl,
      }),
    [item, logistics, quantity, cep, resolvedAddress, selectedQuote, productUrl]
  );

  const whatsappUrl = buildConfiguredWhatsAppUrl(whatsappMessage);

  const handleCopyProductLink = async () => {
    const ok = await copyTextToClipboard(productUrl);
    if (ok) {
      showToast({
        title: 'Link do produto copiado!',
        description: productUrl,
        variant: 'success',
      });
    }
  };

  const has360 = Boolean(item.angles && item.angles.length > 1);

  return (
    <section
      aria-label={`Página do produto ${item.name}`}
      className="py-8 sm:py-12 bg-[#F4F7FB]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb + Back Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200/90">
          <nav
            aria-label="Localização do produto"
            className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500"
          >
            <button
              type="button"
              onClick={() => onSelectCategory('todos')}
              className="min-h-[36px] px-1 hover:text-[#1A4BB8] transition-colors"
            >
              Início
            </button>
            <ChevronRight
              className="w-3.5 h-3.5 text-slate-400 shrink-0"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => onSelectCategory(item.categoryId)}
              className="min-h-[36px] px-1 hover:text-[#1A4BB8] transition-colors"
            >
              {categoryMeta?.cardTitle ?? item.categoryLabel}
            </button>
            <ChevronRight
              className="w-3.5 h-3.5 text-slate-400 shrink-0"
              aria-hidden="true"
            />
            <span className="font-bold text-[#0B1F42] truncate max-w-[260px] sm:max-w-md">
              {item.name}
            </span>
          </nav>

          <button
            type="button"
            onClick={() => onSelectCategory(item.categoryId)}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-[#FFF4CC] border border-slate-200 hover:border-[#E5AD1B] text-xs font-bold text-[#0B1F42] transition-colors whitespace-nowrap"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 text-[#1A4BB8] shrink-0"
              aria-hidden="true"
            />
            <span>Voltar para {categoryMeta?.navLabel ?? item.categoryLabel}</span>
          </button>
        </div>

        {/* Main Product Showcase Card */}
        <div className="mt-6 rounded-3xl bg-white border border-slate-200/90 shadow-[0_18px_42px_-16px_rgba(11,31,66,0.14)] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-start">
            {/* Left Column: Product Visual / 360° Studio */}
            <div className="lg:col-span-6 bg-[#F4F7FB] border-b lg:border-b-0 lg:border-r border-slate-200/80">
              {has360 && item.angles ? (
                <Product360Viewer
                  key={item.id}
                  angles={item.angles}
                  productName={item.name}
                  variant="modal"
                  priority
                />
              ) : (
                <div
                  className={`relative aspect-[4/3] lg:aspect-square max-h-[460px] w-full ${
                    item.imageFit === 'contain' ? 'bg-[#F4F7FB]' : 'bg-slate-100'
                  }`}
                >
                  <SafeImage
                    src={item.image}
                    alt={item.imageAlt}
                    priority
                    className={
                      item.imageFit === 'contain'
                        ? 'w-full h-full object-contain p-6 sm:p-10'
                        : 'w-full h-full object-cover object-center'
                    }
                    fallbackTitle={item.name}
                    fallbackSubtitle={item.imagePlaceholderHint}
                  />
                </div>
              )}

              {/* Highlights & Official Guarantee below image */}
              <div className="p-5 sm:p-6 bg-white border-t border-slate-200/80 space-y-4">
                <div className="p-4 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 space-y-2">
                  <p className="text-[11px] font-bold text-[#1A4BB8] uppercase tracking-wider">
                    Destaques do produto
                  </p>
                  {item.highlights.map((hl) => (
                    <div
                      key={hl}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                    >
                      <Check
                        className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#FFF7DB] border border-[#F7B519]/60 text-xs font-semibold text-[#0B1F42]">
                  <ShieldCheck
                    className="w-5 h-5 text-[#1A4BB8] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Compra segura pelo site (Pix, Cartão em até{' '}
                    {paymentConfig.maxInstallments}x e Boleto) ou WhatsApp oficial (
                    {whatsappDisplay}) · Tangará da Serra – MT
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Price, Quantity, Freight Calculator & WhatsApp Checkout */}
            <div className="lg:col-span-6 p-5 sm:p-8 space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#1A4BB8] uppercase tracking-wide">
                    {item.categoryLabel} · {item.subcategory}
                  </span>
                  <AvailabilityBadge status={item.availability} />
                </div>

                <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-[#0B1F42] tracking-tight leading-tight break-words">
                  {item.name}
                </h1>

                {/* Model, Brand & SKU Code (unboxed clean metadata) */}
                {(item.model || logistics.code || item.brand) && (
                  <p className="mt-2.5 text-xs font-medium text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    {item.model && (
                      <span>
                        Modelo: <strong className="text-[#0B1F42]">{item.model}</strong>
                      </span>
                    )}
                    {item.model && (logistics.code || item.brand) && (
                      <span aria-hidden="true">·</span>
                    )}
                    {logistics.code && (
                      <span className="tabular-nums">
                        Cód.: <strong className="text-[#0B1F42]">{logistics.code}</strong>
                      </span>
                    )}
                    {logistics.code && item.brand && (
                      <span aria-hidden="true">·</span>
                    )}
                    {item.brand && (
                      <span>
                        Marca: <strong className="text-[#0B1F42]">{item.brand}</strong>
                      </span>
                    )}
                  </p>
                )}

                <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                  {item.detailedDescription}
                </p>

                {item.additionalInfo && (
                  <p className="mt-2 text-xs font-semibold text-[#1A4BB8]">
                    {item.additionalInfo}
                  </p>
                )}
              </div>

              {/* Price + Quantity Block */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F7FB] border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold text-[#1A4BB8] uppercase tracking-wider flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Valor comercial</span>
                  </p>
                  {logistics.price !== null ? (
                    <div className="mt-1">
                      <p className="text-2xl sm:text-3xl font-extrabold text-[#0B1F42] tabular-nums">
                        {formatBRL(logistics.price)}
                      </p>
                      {quantity > 1 && (
                        <p className="text-xs font-bold text-[#16A34A] mt-0.5 tabular-nums">
                          Total ({quantity} un.): {formatBRL(logistics.price * quantity)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-1">
                      <p className="text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                        Sob consulta pelo WhatsApp
                      </p>
                      <p className="text-xs text-slate-500">
                        Confirme valor atualizado e condições com nossa equipe.
                      </p>
                    </div>
                  )}
                </div>

                {/* Quantity Selector */}
                <div className="shrink-0">
                  <label
                    htmlFor="product-page-qty"
                    className="block text-[11px] font-extrabold text-[#0B1F42] uppercase tracking-wider mb-1.5"
                  >
                    Quantidade
                  </label>
                  <div className="inline-flex items-center rounded-xl border border-[#C2D3E8] bg-white overflow-hidden shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Diminuir quantidade"
                      className="w-10 h-11 flex items-center justify-center text-[#0B1F42] hover:bg-[#EEF4FC] transition-colors"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      id="product-page-qty"
                      type="number"
                      min={1}
                      max={99}
                      value={quantity}
                      onChange={(e) => {
                        const val = Math.floor(Number(e.target.value) || 1);
                        setQuantity(Math.max(1, Math.min(99, val)));
                      }}
                      className="w-12 h-11 text-center text-sm font-extrabold text-[#0B1F42] border-x border-[#D4E0EE] focus:outline-none tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                      aria-label="Aumentar quantidade"
                      className="w-10 h-11 flex items-center justify-center text-[#0B1F42] hover:bg-[#EEF4FC] transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Integrated Freight Calculator */}
              <ShippingCalculator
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

              {/* Site Checkout (Pix / Card / Boleto) & WhatsApp CTA */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-slate-600">
                  {paymentConfig.enabledMethods.pix && (
                    <span className="inline-flex items-center gap-1">
                      <QrCode className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>
                        Pix
                        {paymentConfig.pixDiscountPercent > 0
                          ? ` (${paymentConfig.pixDiscountPercent}% desc.)`
                          : ''}
                      </span>
                    </span>
                  )}
                  {paymentConfig.enabledMethods.card && (
                    <span className="inline-flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-[#1A4BB8]" aria-hidden="true" />
                      <span>Cartão até {paymentConfig.maxInstallments}x</span>
                    </span>
                  )}
                  {paymentConfig.enabledMethods.boleto && (
                    <span className="inline-flex items-center gap-1">
                      <Barcode className="w-3.5 h-3.5 text-[#0B1F42]" aria-hidden="true" />
                      <span>Boleto Bancário</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    addItem(item, quantity, {
                      openCheckoutNow: true,
                      shippingId: selectedQuote?.id ?? null,
                      cep,
                    })
                  }
                  className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#1A4BB8] hover:bg-[#12378C] text-white text-sm sm:text-base font-extrabold tracking-wide transition-[transform,background-color,box-shadow] duration-200 shadow-[0_8px_24px_rgba(26,75,184,0.32)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1A4BB8]"
                >
                  <ShieldCheck className="w-5 h-5 text-[#F7B519] shrink-0" aria-hidden="true" />
                  <span>COMPRAR NO SITE (PIX, CARTÃO OU BOLETO)</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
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
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF4CC] hover:bg-[#F7B519] border border-[#E5AD1B] text-[#0B1F42] text-xs font-extrabold tracking-wide transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#1A4BB8] shrink-0" aria-hidden="true" />
                    <span>ADICIONAR AO CARRINHO</span>
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold tracking-wide transition-colors shadow-sm"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>COMPRAR PELO WHATSAPP</span>
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowMessagePreview((p) => !p)}
                    className="font-bold text-[#1A4BB8] hover:underline py-1"
                  >
                    {showMessagePreview
                      ? 'Ocultar prévia da mensagem do WhatsApp'
                      : 'Ver prévia da mensagem enviada ao WhatsApp'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyProductLink}
                    className="inline-flex items-center gap-1.5 font-bold text-[#384B65] hover:text-[#0B1F42] py-1"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar link do produto</span>
                  </button>
                </div>

                {showMessagePreview && (
                  <pre className="p-3.5 rounded-xl bg-[#F2F6FC] border border-[#C2D3E8] text-xs text-[#0B1F42] whitespace-pre-wrap font-sans leading-relaxed">
                    {whatsappMessage}
                  </pre>
                )}

                <p className="text-[11px] text-[#52647C] leading-snug">
                  Compre diretamente pelo site com validação de CPF/CNPJ e pagamento
                  via Pix, Cartão ou Boleto, ou negocie com nossa equipe no WhatsApp.
                </p>
              </div>

              {/* Technical Specifications Table */}
              {(item.power ||
                item.voltage ||
                (item.specs && item.specs.length > 0) ||
                logistics.weightKg ||
                logistics.dimensionsCm) && (
                <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 bg-[#F4F7FB] flex items-center gap-2">
                    <Package
                      className="w-4 h-4 text-[#1A4BB8]"
                      aria-hidden="true"
                    />
                    <h2 className="text-xs sm:text-sm font-extrabold text-[#0B1F42]">
                      Especificações Técnicas e Logísticas
                    </h2>
                  </div>
                  <dl className="divide-y divide-[#D4E0EE] text-xs sm:text-sm">
                    {item.power && (
                      <div className="px-4 py-2.5 flex justify-between gap-4">
                        <dt className="text-[#52647C] font-medium shrink-0">
                          Potência
                        </dt>
                        <dd className="text-[#0B1F42] font-bold text-right tabular-nums">
                          {item.power}
                        </dd>
                      </div>
                    )}
                    {item.voltage && (
                      <div className="px-4 py-2.5 flex justify-between gap-4">
                        <dt className="text-[#52647C] font-medium shrink-0">
                          Voltagem
                        </dt>
                        <dd className="text-[#0B1F42] font-bold text-right tabular-nums">
                          {item.voltage}
                        </dd>
                      </div>
                    )}
                    {item.specs?.map((spec) => (
                      <div
                        key={`${spec.label}-${spec.value}`}
                        className="px-4 py-2.5 flex justify-between gap-4"
                      >
                        <dt className="text-[#52647C] font-medium shrink-0">
                          {spec.label}
                        </dt>
                        <dd className="text-[#0B1F42] font-bold text-right tabular-nums break-words">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                    {logistics.weightKg && (
                      <div className="px-4 py-2.5 flex justify-between gap-4 bg-[#F4F8FD]">
                        <dt className="text-[#52647C] font-medium shrink-0">
                          Peso para frete
                        </dt>
                        <dd className="text-[#0B1F42] font-bold text-right tabular-nums">
                          {logistics.weightKg} kg
                        </dd>
                      </div>
                    )}
                    {logistics.dimensionsCm && (
                      <div className="px-4 py-2.5 flex justify-between gap-4 bg-[#F4F8FD]">
                        <dt className="text-[#52647C] font-medium shrink-0">
                          Medidas embaladas (A × L × C)
                        </dt>
                        <dd className="text-[#0B1F42] font-bold text-right tabular-nums">
                          {logistics.dimensionsCm.heightCm} ×{' '}
                          {logistics.dimensionsCm.widthCm} ×{' '}
                          {logistics.dimensionsCm.lengthCm} cm
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Store Trust Strip (4-column guarantees bar) */}
        <StoreTrustBar />

        {/* Related Products in the Same Category */}
        {relatedItems.length > 0 && (
          <div className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                Outros modelos em {categoryMeta?.cardTitle ?? item.categoryLabel}
              </h2>
              <button
                type="button"
                onClick={() => onSelectCategory(item.categoryId)}
                className="text-xs font-extrabold text-[#1A4BB8] hover:underline"
              >
                Ver toda a categoria →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {relatedItems.map((rel) => {
                const relLogistics = resolveProductLogistics(
                  rel,
                  productOverrides[rel.id]
                );
                return (
                  <div
                    key={rel.id}
                    className="rounded-2xl bg-white border border-slate-200/90 hover:border-[#1A4BB8]/40 p-4 flex items-center gap-3.5 shadow-[0_8px_20px_-12px_rgba(11,31,66,0.12)] transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(rel.id)}
                      className="w-20 h-20 rounded-xl bg-[#F4F7FB] border border-slate-100 shrink-0 overflow-hidden"
                      aria-label={`Abrir ${rel.name}`}
                    >
                      <SafeImage
                        src={rel.image}
                        alt={rel.imageAlt}
                        className={
                          rel.imageFit === 'contain'
                            ? 'w-full h-full object-contain p-1.5'
                            : 'w-full h-full object-cover'
                        }
                        fallbackTitle={rel.name}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#1A4BB8] truncate">
                        {rel.subcategory}
                      </p>
                      <h3 className="text-sm font-extrabold text-[#0B1F42] truncate">
                        {rel.name}
                      </h3>
                      <p className="text-xs font-bold text-[#0B1F42] mt-0.5 tabular-nums">
                        {relLogistics.price !== null
                          ? formatBRL(relLogistics.price)
                          : 'Preço sob consulta'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(rel.id)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1A4BB8] hover:text-[#0B1F42]"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ver produto e frete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
