import { MapPin, ShieldCheck } from 'lucide-react';
import { COMPANY_INFO } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

export function AboutSection() {
  const { buildConfiguredWhatsAppUrl } = useStoreConfig();
  return (
    <section
      id="sobre"
      className="scroll-mt-24 py-14 sm:py-20 bg-white border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-stretch">
          {/* Image Column */}
          <div className="lg:col-span-6">
            <div className="relative h-full aspect-[16/10] lg:aspect-auto lg:min-h-[380px] rounded-3xl overflow-hidden border border-slate-200/90 bg-[#07142B] shadow-[0_20px_44px_rgba(11,31,66,0.12)]">
              <SafeImage
                src={COMPANY_INFO.aboutImage}
                alt="Fachada real da loja Clima Solar Climatizadores em Tangará da Serra – MT, representação e assistência técnica autorizada Rotoplast"
                className="w-full h-full object-cover object-center"
                fallbackTitle="Clima Solar Climatizadores"
              />
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#07142B]/85 text-white text-xs font-bold border border-white/15 backdrop-blur-md">
                <ShieldCheck className="w-4 h-4 text-[#F7B519]" aria-hidden="true" />
                <span>Autorizada Rotoplast</span>
              </div>
            </div>
          </div>

          {/* Content Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#1A4BB8]">
              Sobre a Empresa
            </p>
            <h2 className="mt-2.5 text-[1.6rem] sm:text-4xl font-extrabold text-[#0B1F42] tracking-tight text-balance break-words">
              CONHEÇA A CLIMA SOLAR
            </h2>

            <div className="mt-5 sm:mt-6 space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              <p>
                A Clima Solar Climatizadores atua com vendas, manutenção,
                locação e soluções completas em climatização, oferecendo
                climatizadores, peças de reposição, acessórios e componentes
                para atender às necessidades de seus clientes.
              </p>
              <p>
                Localizada em Tangará da Serra – MT, nossa loja conta com
                representação e assistência técnica autorizada Rotoplast,
                oferecendo variedade, praticidade e atendimento técnico
                especializado.
              </p>
              <p>
                Atendemos demandas residenciais, comerciais e industriais em
                Tangará da Serra e região, auxiliando você a encontrar o
                equipamento Rotoplast ou a peça exata que precisa.
              </p>
            </div>

            <div className="mt-7 p-4 sm:p-5 rounded-2xl bg-[#F4F7FB] border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-sm font-bold text-[#0B1F42]">
                <span className="w-10 h-10 rounded-xl bg-[#0B1F42] text-[#F7B519] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </span>
                <span>Jardim Europa · Tangará da Serra – MT</span>
              </div>

              <a
                href={buildConfiguredWhatsAppUrl(
                  'Olá! Gostaria de conhecer melhor as soluções da Clima Solar Climatizadores.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-[13px] font-bold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(22,163,74,0.25)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#16A34A]"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>FALAR NO WHATSAPP</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
