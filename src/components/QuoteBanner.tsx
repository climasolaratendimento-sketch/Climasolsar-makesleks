import { useStoreConfig } from '../context/StoreConfigContext';
import { WhatsAppIcon } from './WhatsAppIcon';

export function QuoteBanner() {
  const { defaultWhatsappUrl } = useStoreConfig();

  return (
    <section className="py-14 sm:py-20 bg-gradient-to-br from-[#07142B] via-[#0B1F42] to-[#13387D] text-white relative overflow-hidden">
      <div
        className="pointer-events-none absolute left-1/2 -top-24 -translate-x-1/2 w-[520px] h-56 rounded-full bg-[#1A4BB8]/30 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F7B519]">
          Atendimento Direto com Nossa Equipe
        </p>

        <h2 className="mt-3 text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight text-balance break-words">
          NÃO ENCONTROU O QUE ESTÁ PROCURANDO?
        </h2>

        <p className="mt-4 sm:mt-5 text-sm sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
          Precisa de uma peça específica, um climatizador ou deseja consultar
          nossos produtos? Fale com nossa equipe. Estamos prontos para ajudar
          você a encontrar o que precisa!
        </p>

        <div className="mt-8 flex justify-center">
          <a
            href={defaultWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-sm font-extrabold tracking-wide transition-all duration-200 whitespace-nowrap shadow-[0_8px_24px_rgba(247,181,25,0.26)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F42] focus-visible:ring-[#F7B519]"
          >
            <span className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <WhatsAppIcon className="w-3.5 h-3.5" />
            </span>
            <span>ATENDIMENTO PELO WHATSAPP</span>
          </a>
        </div>
      </div>
    </section>
  );
}
