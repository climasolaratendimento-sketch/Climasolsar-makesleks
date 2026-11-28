import { MapPin, Phone, Share2, Settings } from 'lucide-react';
import { CATEGORY_SECTIONS, COMPANY_INFO, CategoryId } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { WhatsAppIcon } from './WhatsAppIcon';

interface FooterProps {
  onNavigateCategory: (
    category: CategoryId | 'todos',
    scrollToSectionId?: string
  ) => void;
  onOpenAdmin?: () => void;
  onOpenOrderTracker?: () => void;
}

export function Footer({
  onNavigateCategory,
  onOpenAdmin,
  onOpenOrderTracker,
}: FooterProps) {
  const { defaultWhatsappUrl, whatsappDisplay, paymentConfig } = useStoreConfig();
  return (
    <footer className="bg-[#07142B] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Presentation */}
          <div className="lg:col-span-4">
            <a
              href="#inicio"
              onClick={(e) => {
                e.preventDefault();
                onNavigateCategory('todos', 'inicio');
              }}
              className="inline-block bg-white rounded-xl px-3.5 py-2 shadow-xs"
              aria-label="Clima Solar Climatizadores"
            >
              <img
                src={COMPANY_INFO.logoSrc}
                alt="Clima Solar Climatizadores"
                loading="lazy"
                decoding="async"
                className="h-10 w-auto object-contain"
              />
            </a>

            <p className="mt-5 text-sm text-slate-300 leading-relaxed max-w-sm">
              Soluções em climatização, climatizadores evaporativos, comerciais e
              industriais, peças de reposição, componentes e acessórios em
              Tangará da Serra – Mato Grosso.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.15em] text-white">
              Navegação
            </h3>
            <ul className="mt-3.5 space-y-1 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCategory('todos', 'inicio')}
                  className="py-1.5 text-left text-slate-300 hover:text-[#F7B519] transition-colors"
                >
                  Início
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCategory('todos', 'nossos-produtos')}
                  className="py-1.5 text-left text-slate-300 hover:text-[#F7B519] transition-colors"
                >
                  Todas as Categorias
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCategory('todos', 'visita-tecnica')}
                  className="py-1.5 text-left text-slate-300 hover:text-[#F7B519] transition-colors"
                >
                  Solicitar Visita Técnica
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCategory('todos', 'sobre')}
                  className="py-1.5 text-left text-slate-300 hover:text-[#F7B519] transition-colors"
                >
                  Sobre a Clima Solar
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCategory('todos', 'contato')}
                  className="py-1.5 text-left text-slate-300 hover:text-[#F7B519] transition-colors"
                >
                  Contato
                </button>
              </li>
              {onOpenOrderTracker && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenOrderTracker}
                    className="py-1.5 text-left text-[#F7B519] hover:text-white font-semibold transition-colors"
                  >
                    Acompanhar Pedido
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* All 9 Individual Product Categories */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.15em] text-white">
              Categorias de Produtos
            </h3>
            <ul className="mt-3.5 space-y-1 text-sm">
              {CATEGORY_SECTIONS.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateCategory(cat.id)}
                    className="py-1 text-left text-slate-300 hover:text-[#F7B519] transition-colors"
                  >
                    {cat.cardTitle}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Address, Contact & Social Channels */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.15em] text-white">
              Atendimento e Endereço
            </h3>

            <div className="flex items-start gap-2.5 text-sm">
              <MapPin
                className="w-4 h-4 text-[#F7B519] shrink-0 mt-1"
                aria-hidden="true"
              />
              <span>{COMPANY_INFO.address.full}.</span>
            </div>

            <div className="flex items-center gap-2.5 text-sm tabular-nums">
              <Phone
                className="w-4 h-4 text-[#F7B519] shrink-0"
                aria-hidden="true"
              />
              <a
                href={COMPANY_INFO.phoneHref}
                className="hover:text-white transition-colors"
              >
                {COMPANY_INFO.phoneDisplay}
              </a>
            </div>

            <div className="flex items-center gap-2.5 text-sm tabular-nums">
              <WhatsAppIcon className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <a
                href={defaultWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                WhatsApp: {whatsappDisplay}
              </a>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-start gap-2.5 text-xs text-slate-400">
              <Share2
                className="w-4 h-4 text-[#F7B519] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Redes sociais oficiais da Clima Solar: consulte nossos perfis
                diretamente pelo WhatsApp.
              </span>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-7 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} Clima Solar Climatizadores. Todos
            os direitos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Pagamento: Pix · Cartão até {paymentConfig.maxInstallments}x · Boleto
            </span>
            <span>Tangará da Serra – MT</span>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-slate-200 font-semibold transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-[#F7B519]" aria-hidden="true" />
                <span>Configurações da Loja</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
