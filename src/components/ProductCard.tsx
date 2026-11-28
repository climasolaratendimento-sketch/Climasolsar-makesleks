import {
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  Wind,
  Building2,
  Factory,
  Layers,
  Cog,
  Droplets,
  Fan,
  Sliders,
  Cpu,
  Filter,
  Gauge,
  Wrench,
  Package,
  Hammer,
  ShieldCheck,
  Sparkles,
  Scale,
  Check,
  Truck,
  ShoppingBag,
  Plus,
} from 'lucide-react';
import {
  AVAILABILITY_CONFIG,
  AvailabilityStatus,
  CatalogItem,
  ProductIconKey,
} from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { useCart } from '../context/CartContext';
import {
  buildWhatsAppPurchaseMessage,
  formatBRL,
  resolveProductLogistics,
} from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { Product360Viewer } from './Product360Viewer';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const meta = AVAILABILITY_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold leading-none whitespace-nowrap shrink-0 ${meta.badgeClass}`}
    >
      {status === 'available' && (
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      {status === 'consult' && (
        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      {status === 'unavailable' && (
        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      <span>{meta.label}</span>
    </span>
  );
}

export function ProductIcon({
  iconKey,
  className = 'w-4 h-4',
}: {
  iconKey: ProductIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'wind':
      return <Wind className={className} aria-hidden="true" />;
    case 'building':
      return <Building2 className={className} aria-hidden="true" />;
    case 'factory':
      return <Factory className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'cog':
      return <Cog className={className} aria-hidden="true" />;
    case 'droplets':
      return <Droplets className={className} aria-hidden="true" />;
    case 'fan':
      return <Fan className={className} aria-hidden="true" />;
    case 'sliders':
      return <Sliders className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'filter':
      return <Filter className={className} aria-hidden="true" />;
    case 'gauge':
      return <Gauge className={className} aria-hidden="true" />;
    case 'wrench':
      return <Wrench className={className} aria-hidden="true" />;
    case 'package':
      return <Package className={className} aria-hidden="true" />;
    case 'hammer':
      return <Hammer className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

interface ProductCardProps {
  item: CatalogItem;
  index: number;
  onOpenDetails: (item: CatalogItem) => void;
  compareSelected?: boolean;
  onToggleCompare?: (item: CatalogItem) => void;
}

export function ProductCard({
  item,
  index,
  onOpenDetails,
  compareSelected = false,
  onToggleCompare,
}: ProductCardProps) {
  const { productOverrides, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const logistics = resolveProductLogistics(item, productOverrides[item.id]);

  const has360Angles = Boolean(item.angles && item.angles.length > 1);
  const isAboveFold = index < 3;

  const whatsappUrl = buildConfiguredWhatsAppUrl(
    buildWhatsAppPurchaseMessage({
      item,
      logistics,
      quantity: 1,
    })
  );

  return (
    <article
      className={`group h-full flex flex-col bg-white rounded-2xl border shadow-[0_10px_28px_-14px_rgba(11,31,66,0.12)] hover:shadow-[0_22px_42px_-16px_rgba(11,31,66,0.18)] hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 overflow-hidden ${
        compareSelected
          ? 'border-[#1A4BB8] ring-2 ring-[#1A4BB8]/25'
          : 'border-slate-200/90 hover:border-[#1A4BB8]/40'
      }`}
    >
      {has360Angles && item.angles ? (
        <Product360Viewer
          angles={item.angles}
          productName={item.name}
          variant="card"
          priority={isAboveFold}
          onOpenDetails={() => onOpenDetails(item)}
        />
      ) : (
        <button
          type="button"
          onClick={() => onOpenDetails(item)}
          className={`relative aspect-[4/3] w-full overflow-hidden border-b border-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1A4BB8] ${
            item.imageFit === 'contain' ? 'bg-[#F4F7FB]' : 'bg-slate-100'
          }`}
          aria-label={`Ver produto e calcular frete de ${item.name}`}
        >
          <SafeImage
            src={item.image}
            alt={item.imageAlt}
            priority={isAboveFold}
            className={
              item.imageFit === 'contain'
                ? 'w-full h-full object-contain p-5 transition-transform duration-300 ease-out group-hover:scale-[1.03]'
                : 'w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]'
            }
            fallbackTitle={item.name}
            fallbackSubtitle={item.imagePlaceholderHint}
          />
        </button>
      )}

      {/* Card Body */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold text-[#1A4BB8] uppercase tracking-wider leading-snug">
            {item.subcategory}
            {logistics.code ? ` · Cód. ${logistics.code}` : ''}
          </p>
          <AvailabilityBadge status={item.availability} />
        </div>

        <h3 className="mt-2 text-lg font-extrabold text-[#0B1F42] tracking-tight leading-snug break-words">
          <button
            type="button"
            onClick={() => onOpenDetails(item)}
            className="text-left hover:text-[#1A4BB8] transition-colors"
          >
            {item.name}
          </button>
        </h3>

        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          {item.shortDescription}
        </p>

        {/* Price Line */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-baseline justify-between gap-2">
          <span className="text-base font-extrabold text-[#0B1F42] tabular-nums">
            {logistics.price !== null
              ? formatBRL(logistics.price)
              : 'Sob consulta'}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            Frete no detalhe
          </span>
        </div>

        {/* Clean Hairline Specs */}
        {(item.brand ||
          item.power ||
          item.voltage ||
          (item.specs && item.specs.length > 0)) && (
          <div className="mt-3 divide-y divide-slate-100 text-xs text-slate-600 border-y border-slate-100">
            {item.brand && (
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="shrink-0">Marca</span>
                <span className="font-semibold text-[#0B1F42] truncate text-right">
                  {item.brand}
                </span>
              </div>
            )}
            {item.power && (
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="shrink-0">Potência</span>
                <span className="font-semibold text-[#0B1F42] truncate text-right tabular-nums">
                  {item.power}
                </span>
              </div>
            )}
            {item.voltage && (
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="shrink-0">Voltagem</span>
                <span className="font-semibold text-[#0B1F42] truncate text-right tabular-nums">
                  {item.voltage}
                </span>
              </div>
            )}
            {!item.power &&
              item.specs?.slice(0, item.voltage ? 1 : 2).map((spec) => (
                <div
                  key={spec.label}
                  className="py-1.5 flex items-center justify-between gap-2"
                >
                  <span className="shrink-0">{spec.label}</span>
                  <span className="font-semibold text-[#0B1F42] truncate text-right tabular-nums">
                    {spec.value}
                  </span>
                </div>
              ))}
          </div>
        )}

        {/* Bottom Pinned Metadata + Uniform Action Buttons */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-md bg-[#F4F7FB] text-[#1A4BB8] border border-slate-200/80 flex items-center justify-center shrink-0">
                <ProductIcon iconKey={item.iconKey} className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{item.applicationHint}</span>
            </div>

            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(item)}
                aria-pressed={compareSelected}
                className={`min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                  compareSelected
                    ? 'bg-[#0B1F42] border-[#0B1F42] text-white'
                    : 'bg-[#F4F7FB] hover:bg-slate-200/70 border-slate-200 text-[#0B1F42]'
                }`}
              >
                {compareSelected ? (
                  <Check className="w-3 h-3 text-[#4ADE80]" aria-hidden="true" />
                ) : (
                  <Scale className="w-3 h-3 text-[#1A4BB8]" aria-hidden="true" />
                )}
                <span>{compareSelected ? 'Comparando' : 'Comparar'}</span>
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => addItem(item, 1, { openCheckoutNow: true })}
                className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] text-white text-xs sm:text-[13px] font-extrabold tracking-wide transition-colors whitespace-nowrap shadow-sm"
              >
                <ShoppingBag className="w-4 h-4 text-[#F7B519] shrink-0" aria-hidden="true" />
                <span>COMPRAR NO SITE</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  addItem(item, 1, { openCartDrawer: true });
                  showToast({
                    title: 'Adicionado ao carrinho!',
                    description: item.name,
                    variant: 'success',
                  });
                }}
                aria-label={`Adicionar ${item.name} ao carrinho`}
                title="Adicionar ao carrinho"
                className="min-h-[42px] w-11 inline-flex items-center justify-center rounded-xl bg-[#FFF4CC] hover:bg-[#F7B519] border border-[#E5AD1B] text-[#0B1F42] transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold tracking-wide transition-colors whitespace-nowrap"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>COMPRAR PELO WHATSAPP</span>
            </a>

            <button
              type="button"
              onClick={() => onOpenDetails(item)}
              className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#F4F7FB] hover:bg-[#FFF4CC] border border-slate-200 hover:border-[#E5AD1B] text-[#0B1F42] text-xs font-bold tracking-wide transition-colors duration-200 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1A4BB8]"
            >
              <Truck className="w-3.5 h-3.5 shrink-0 text-[#1A4BB8]" aria-hidden="true" />
              <span>
                {has360Angles ? 'CALCULAR FRETE E 360°' : 'VER DETALHES E FRETE'}
              </span>
              <Eye className="w-3.5 h-3.5 shrink-0 text-slate-400 hidden sm:inline" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

