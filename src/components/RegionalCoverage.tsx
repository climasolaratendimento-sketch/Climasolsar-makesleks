import { Compass } from 'lucide-react';
import { useStoreConfig } from '../context/StoreConfigContext';
import { WhatsAppIcon } from './WhatsAppIcon';

export function RegionalCoverage() {
  const { buildConfiguredWhatsAppUrl } = useStoreConfig();
  return (
    <section className="py-12 sm:py-16 bg-[#F4F7FB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#07142B] via-[#0B1F42] to-[#143A7A] text-white border border-white/10 rounded-3xl p-6 sm:p-10 lg:p-14 shadow-[0_24px_50px_rgba(7,20,43,0.2)]">
          <div
            className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#F7B519]/12 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#F7B519]">
                <Compass className="w-4 h-4 text-[#F7B519] shrink-0" aria-hidden="true" />
                <span>Atendimento em Toda a Região</span>
              </div>

              <h2 className="mt-3 text-[1.45rem] sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight text-balance break-words">
                TANGARÁ DA SERRA E REGIÃO: CONTE COM A CLIMA SOLAR!
              </h2>

              <div className="mt-5 space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                <p>
                  Está procurando climatizadores, peças ou acessórios? Entre em
                  contato com a Clima Solar!
                </p>
                <p>
                  Estamos em Tangará da Serra – MT, preparados para atender
                  consultas de clientes da cidade e de toda a região.
                </p>
                <p>
                  Consulte nossos produtos, disponibilidade e condições de
                  atendimento diretamente com nossa equipe.
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <a
                href={buildConfiguredWhatsAppUrl(
                  'Olá! Vim pelo site da Clima Solar e gostaria de consultar produtos e condições de atendimento para minha cidade/região.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 shadow-[0_8px_22px_rgba(247,181,25,0.25)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F42] focus-visible:ring-[#F7B519]"
              >
                <span className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                </span>
                <span>SOLICITAR ORÇAMENTO</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
