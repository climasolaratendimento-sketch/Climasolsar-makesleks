import { useEffect, useMemo } from 'react';
import {
  X,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ShieldCheck,
  ArrowRight,
  QrCode,
  CreditCard,
  Barcode,
} from 'lucide-react';
import { CATALOG_ITEMS } from '../data/catalog';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreConfigContext';
import { formatBRL, resolveProductLogistics } from '../utils/productLogistics';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

export function CartDrawer() {
  const {
    items,
    totalQuantity,
    isCartOpen,
    closeCart,
    openCheckout,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const {
    productOverrides,
    paymentConfig,
    buildConfiguredWhatsAppUrl,
  } = useStoreConfig();

  useEffect(() => {
    if (!isCartOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isCartOpen, closeCart]);

  const resolvedEntries = useMemo(() => {
    return items
      .map((entry) => {
        const catalogItem = CATALOG_ITEMS.find((p) => p.id === entry.productId);
        if (!catalogItem) return null;
        const logistics = resolveProductLogistics(
          catalogItem,
          productOverrides[catalogItem.id]
        );
        return {
          ...entry,
          item: catalogItem,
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
    return { hasAllPrices: all, subtotal: sum };
  }, [resolvedEntries]);

  const whatsappCartUrl = useMemo(() => {
    const lines = [
      'Olá! Gostaria de finalizar meu pedido com os itens do meu carrinho na Clima Solar:',
      '',
    ];
    for (const row of resolvedEntries) {
      const priceText =
        row.logistics.price !== null
          ? formatBRL(row.logistics.price)
          : 'Sob consulta';
      lines.push(`• ${row.quantity}x ${row.item.name} (${priceText})`);
    }
    if (hasAllPrices) {
      lines.push('');
      lines.push(`• Subtotal dos itens: ${formatBRL(subtotal)}`);
    }
    lines.push('');
    lines.push('Formas de interesse: Pix, Cartão ou Boleto.');
    return buildConfiguredWhatsAppUrl(lines.join('\n'));
  }, [resolvedEntries, hasAllPrices, subtotal, buildConfiguredWhatsAppUrl]);

  if (!isCartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#07142B]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={closeCart}
    >
      <div
        className="w-full max-w-md h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B1F42] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="cart-drawer-title"
                className="text-base font-extrabold tracking-tight"
              >
                Carrinho de Compras
              </h2>
              <p className="text-xs text-slate-300 tabular-nums">
                {totalQuantity} {totalQuantity === 1 ? 'item selecionado' : 'itens selecionados'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label="Fechar carrinho"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto bg-[#F4F7FB] p-4 sm:p-5 space-y-3">
          {resolvedEntries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#1A4BB8] shadow-xs mb-4">
                <ShoppingBag className="w-8 h-8" aria-hidden="true" />
              </div>
              <h3 className="text-base font-extrabold text-[#0B1F42]">
                Seu carrinho está vazio
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-xs">
                Escolha climatizadores ou peças de reposição e clique em
                &ldquo;Comprar no site&rdquo; para pagar com Pix, Cartão ou
                Boleto.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-5 min-h-[42px] px-5 py-2.5 rounded-xl bg-[#0B1F42] text-white text-xs font-extrabold hover:bg-[#13387D] transition-colors"
              >
                Explorar catálogo
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>Itens do pedido</span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="font-bold text-slate-500 hover:text-red-600 transition-colors"
                >
                  Limpar carrinho
                </button>
              </div>

              {resolvedEntries.map((row) => (
                <article
                  key={row.productId}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 flex gap-3 shadow-2xs"
                >
                  <div className="w-20 h-20 rounded-xl bg-[#F4F7FB] border border-slate-100 shrink-0 overflow-hidden flex items-center justify-center p-1.5">
                    <SafeImage
                      src={row.item.image}
                      alt={row.item.imageAlt}
                      className="w-full h-full object-contain"
                      fallbackTitle={row.item.name}
                    />
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#1A4BB8] uppercase truncate">
                          {row.item.categoryLabel}
                        </p>
                        <h3 className="text-xs sm:text-sm font-extrabold text-[#0B1F42] leading-snug line-clamp-2">
                          {row.item.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(row.productId)}
                        aria-label={`Remover ${row.item.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F4F7FB]">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(row.productId, row.quantity - 1)
                          }
                          aria-label="Diminuir quantidade"
                          className="w-7 h-7 flex items-center justify-center text-[#0B1F42] hover:bg-slate-200/70 rounded-l-lg"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="px-2.5 text-xs font-extrabold text-[#0B1F42] tabular-nums">
                          {row.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(row.productId, row.quantity + 1)
                          }
                          aria-label="Aumentar quantidade"
                          className="w-7 h-7 flex items-center justify-center text-[#0B1F42] hover:bg-slate-200/70 rounded-r-lg"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        {row.lineTotal !== null ? (
                          <p className="text-sm font-extrabold text-[#0B1F42]">
                            {formatBRL(row.lineTotal)}
                          </p>
                        ) : (
                          <p className="text-xs font-bold text-[#EA580C]">
                            Sob consulta
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </>
          )}
        </div>

        {/* Footer Totals & Actions */}
        {resolvedEntries.length > 0 && (
          <div className="bg-white border-t border-slate-200 p-4 sm:p-5 space-y-3.5 shrink-0">
            <div className="rounded-xl bg-[#F4F7FB] border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0B1F42]">Subtotal dos itens</span>
              <span className="text-base font-extrabold text-[#0B1F42] tabular-nums">
                {hasAllPrices ? formatBRL(subtotal) : 'Sob consulta'}
              </span>
            </div>

            {!hasAllPrices && (
              <p className="text-[11px] text-slate-600 leading-snug">
                Itens sem preço fixo podem finalizar o pedido normalmente pelo
                site para confirmação de valor, Pix, Cartão ou Boleto com a
                nossa equipe.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-slate-600">
              {paymentConfig.enabledMethods.pix && (
                <span className="inline-flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  <span>Pix</span>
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
                  <span>Boleto</span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => openCheckout()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#F7B519]" aria-hidden="true" />
              <span>FINALIZAR COMPRA SEGURA NO SITE</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <a
              href={whatsappCartUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>OU FECHAR PELO WHATSAPP</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
