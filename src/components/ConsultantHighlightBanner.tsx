import { Compass, ArrowRight, Wind, Wrench, Layers } from 'lucide-react';

interface ConsultantHighlightBannerProps {
  onOpenConsultant: () => void;
}

export function ConsultantHighlightBanner({
  onOpenConsultant,
}: ConsultantHighlightBannerProps) {
  return (
    <section
      aria-labelledby="consultant-banner-heading"
      className="bg-[#EEF4FC] py-8 sm:py-10 border-b border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#07142B] via-[#0B1F42] to-[#13387D] text-white shadow-[0_22px_50px_-16px_rgba(7,20,43,0.45)] border border-[#1A4BB8]/40">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#EA580C]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-[#1A4BB8]/35 blur-3xl"
          />

          <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#FB923C]">
                <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Consultor Inteligente ClimaSolar · Venda Assistida</span>
              </div>

              <h2
                id="consultant-banner-heading"
                className="text-2xl sm:text-3xl lg:text-[2.15rem] font-extrabold text-white tracking-tight leading-[1.12] text-balance"
              >
                NÃO SABE QUAL CLIMATIZADOR ESCOLHER?
              </h2>

              <p className="text-sm sm:text-base lg:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Deixe nosso consultor inteligente encontrar a melhor solução para
                você.
              </p>

              <div className="pt-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-200/90 max-w-2xl">
                <div className="flex items-center gap-2 rounded-xl bg-white/8 border border-white/10 px-3 py-2">
                  <Wind className="w-4 h-4 text-[#FB923C] shrink-0" aria-hidden="true" />
                  <span className="font-semibold">Climatizadores sob medida</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/8 border border-white/10 px-3 py-2">
                  <Layers className="w-4 h-4 text-[#FB923C] shrink-0" aria-hidden="true" />
                  <span className="font-semibold">Peças por marca e modelo</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/8 border border-white/10 px-3 py-2">
                  <Wrench className="w-4 h-4 text-[#FB923C] shrink-0" aria-hidden="true" />
                  <span className="font-semibold">Eventos e manutenção</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-center gap-3">
              <button
                type="button"
                onClick={onOpenConsultant}
                className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-[#EA580C] hover:bg-[#F97316] text-white text-sm font-extrabold tracking-wide shadow-[0_14px_30px_-8px_rgba(234,88,12,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F42] focus-visible:ring-[#FB923C]"
              >
                <Compass className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>ENCONTRAR MEU CLIMATIZADOR</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <p className="text-xs text-slate-300 text-center lg:text-right">
                Atendimento guiado em menos de 1 minuto com orçamento direto no
                WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
