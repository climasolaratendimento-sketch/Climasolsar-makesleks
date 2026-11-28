import { useState } from 'react';
import {
  ArrowRight,
  Layers,
  Cog,
  Cpu,
  Wrench,
} from 'lucide-react';
import { COMPANY_INFO, CategoryId } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeroProps {
  onSelectCategory?: (category: CategoryId) => void;
  onOpenTechnicalVisit?: () => void;
}

const HERO_SHOWCASE_TABS: Array<{
  id: CategoryId;
  tabLabel: string;
  title: string;
  subtitle: string;
  highlight: string;
  image: string;
  imageFit: 'contain' | 'cover';
  icon: typeof Layers;
}> = [
  {
    id: 'placas-evaporativas',
    tabLabel: 'Placas',
    title: 'Placas Evaporativas Evapor Clima',
    subtitle: 'Colmeias pintadas e onda baixa de 10 cm, 15 cm e 20 cm sob medida',
    highlight: '12 modelos prontos para reposição',
    image: '/assets/evaporclima/placa-evaporativa-pintada-1-50-x-0-60-x-0-15.jpg',
    imageFit: 'contain',
    icon: Layers,
  },
  {
    id: 'motores',
    tabLabel: 'Motores & Bombas',
    title: 'Motores S9 e Linha Portátil',
    subtitle: 'Motores industriais S9 de 1,0 a 3,0 CV, portáteis, swing e bombas até 5.000 L/h',
    highlight: 'Reposição original Rotoplast & Evapor Clima',
    image: '/assets/evaporclima/motor-s9-1-5cv.jpg',
    imageFit: 'contain',
    icon: Cog,
  },
  {
    id: 'eletrica',
    tabLabel: 'Elétrica & Hélices',
    title: 'Placas Eletrônicas, Controles e Hélices',
    subtitle: 'Controles remotos, quadros Touch, inversores, sensores e hélices balanceadas',
    highlight: 'Compatibilidade confirmada no WhatsApp',
    image: '/src/assets/images/prod_peca_placas_1795714198433.jpg',
    imageFit: 'cover',
    icon: Cpu,
  },
];

export function Hero({ onSelectCategory, onOpenTechnicalVisit }: HeroProps) {
  const { defaultWhatsappUrl, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const currentTab = HERO_SHOWCASE_TABS[activeTabIdx];

  return (
    <section
      id="inicio"
      className="relative flex items-center overflow-hidden bg-[#07142B]"
    >
      {/* Background Architectural Image */}
      <div className="absolute inset-0">
        <SafeImage
          src={COMPANY_INFO.heroImage}
          alt="Ambiente comercial equipado com climatizadores evaporativos e assistência Clima Solar"
          priority
          className="w-full h-full object-cover object-center"
          fallbackTitle="Clima Solar Climatizadores"
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#061126]/95 via-[#0B1F42]/90 to-[#13387D]/82"
          aria-hidden="true"
        />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Copy Column: Parts-First Value Proposition */}
          <div className="lg:col-span-7">
            <p className="text-xs sm:text-sm font-semibold text-[#F7B519] tracking-wide mb-3">
              Tangará da Serra – MT · Peças Originais e Assistência Rotoplast & Evapor Clima
            </p>

            <h1 className="text-[1.85rem] sm:text-4xl lg:text-[3.2rem] font-extrabold text-white tracking-tight leading-[1.08] text-balance break-words">
              PEÇAS PARA CLIMATIZADORES
            </h1>

            <p className="mt-3.5 text-lg sm:text-2xl font-bold text-[#FFE28A] leading-snug text-balance">
              Clima Solar: reposição completa com envio para todo o Brasil.
            </p>

            <p className="mt-3.5 text-sm sm:text-base lg:text-lg text-slate-200/90 leading-relaxed max-w-xl">
              Placas evaporativas Evapor Clima, motores S9, bombas submersas,
              hélices, controles, inversores e colmeias sob medida — além da linha
              completa de climatizadores Rotoplast e visita técnica especializada.
            </p>

            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              <a
                href="#nossos-produtos"
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 shadow-[0_10px_26px_-6px_rgba(247,181,25,0.45)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07142B] focus-visible:ring-[#F7B519]"
              >
                <span>VER CATÁLOGO DE PEÇAS</span>
                <ArrowRight className="w-4 h-4 shrink-0 text-[#0B1F42]" aria-hidden="true" />
              </a>

              <a
                href={defaultWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 shadow-lg hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07142B] focus-visible:ring-[#22C55E]"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>PEDIR PEÇA NO WHATSAPP</span>
              </a>

              <button
                type="button"
                onClick={() => onOpenTechnicalVisit?.()}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/25 text-white text-xs sm:text-sm font-bold tracking-wide backdrop-blur-sm transition-all duration-200 whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07142B] focus-visible:ring-white"
              >
                <Wrench className="w-4 h-4 shrink-0 text-[#F7B519]" aria-hidden="true" />
                <span>VISITA TÉCNICA</span>
              </button>
            </div>
          </div>

          {/* Right Interactive Parts Showcase Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/98 backdrop-blur-md border border-white/20 shadow-[0_24px_60px_-14px_rgba(4,12,28,0.65)] overflow-hidden text-[#0B1F42]">
              <div
                role="tablist"
                aria-label="Linhas de peças em destaque"
                className="grid grid-cols-3 gap-1 p-1.5 bg-slate-100/90 border-b border-slate-200/80"
              >
                {HERO_SHOWCASE_TABS.map((tab, idx) => {
                  const Icon = tab.icon;
                  const active = idx === activeTabIdx;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTabIdx(idx)}
                      className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0B1F42] shadow-sm'
                          : 'text-slate-600 hover:text-[#0B1F42]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-[#1A4BB8]' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{tab.tabLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-12 gap-4 items-center">
                <div className="col-span-5 relative aspect-square rounded-2xl bg-[#F4F7FB] border border-slate-200/70 overflow-hidden flex items-center justify-center">
                  <SafeImage
                    src={currentTab.image}
                    alt={currentTab.title}
                    priority
                    className={
                      currentTab.imageFit === 'contain'
                        ? 'w-full h-full object-contain p-3'
                        : 'w-full h-full object-cover object-center'
                    }
                    fallbackTitle={currentTab.title}
                  />
                </div>

                <div className="col-span-7 flex flex-col justify-between gap-2.5 min-w-0">
                  <div>
                    <p className="text-[11px] font-bold text-[#1A4BB8] tracking-wide">
                      {currentTab.highlight}
                    </p>
                    <h2 className="mt-1 text-base sm:text-lg font-extrabold text-[#0B1F42] leading-tight">
                      {currentTab.title}
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {currentTab.subtitle}
                    </p>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCategory?.(currentTab.id)}
                      className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs font-extrabold whitespace-nowrap transition-colors shadow-xs"
                    >
                      <span>Ver peças</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <a
                      href={buildConfiguredWhatsAppUrl(
                        `Olá! Vim pelo site da Clima Solar e gostaria de cotar peças de: ${currentTab.title}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Orçar ${currentTab.title} no WhatsApp`}
                      className="min-h-[40px] w-10 inline-flex items-center justify-center rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white transition-colors shrink-0"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
