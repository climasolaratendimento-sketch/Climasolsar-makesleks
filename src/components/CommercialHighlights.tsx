import { Layers, UserCheck, Compass, ClipboardCheck } from 'lucide-react';

const HIGHLIGHTS = [
  {
    number: '01.',
    title: 'Estoque completo de peças',
    description:
      'Placas evaporativas Evapor Clima (10, 15 e 20 cm), motores S9, bombas submersas, hélices, controles e colmeias sob medida.',
    icon: Layers,
    topBorder: 'border-t-[#F7B519]',
    iconBg: 'bg-[#F7B519] text-[#0B1F42] border border-[#D99B0E]',
    numColor: 'text-[#1A4BB8]',
  },
  {
    number: '02.',
    title: 'Identificação rápida da peça',
    description:
      'Equipe preparada para confirmar medidas, voltagem, potência e compatibilidade pelo WhatsApp antes do envio.',
    icon: UserCheck,
    topBorder: 'border-t-[#1A4BB8]',
    iconBg: 'bg-[#FFF4CC] text-[#0B1F42] border border-[#E5AD1B]',
    numColor: 'text-[#B45309]',
  },
  {
    number: '03.',
    title: 'Atendimento técnico e equipamentos',
    description:
      'Além das peças de reposição, trabalhamos com toda a linha de climatizadores Rotoplast e agendamos visita técnica.',
    icon: Compass,
    topBorder: 'border-t-[#F7B519]',
    iconBg: 'bg-[#F7B519] text-[#0B1F42] border border-[#D99B0E]',
    numColor: 'text-[#1A4BB8]',
  },
  {
    number: '04.',
    title: 'Frete calculado e pedido direto',
    description:
      'Simule o frete pelo CEP na página de cada item e envie seu pedido pronto diretamente para o WhatsApp da loja.',
    icon: ClipboardCheck,
    topBorder: 'border-t-[#16A34A]',
    iconBg: 'bg-[#ECFDF5] text-[#16A34A] border border-[#86EFAC]',
    numColor: 'text-[#16A34A]',
  },
];

export function CommercialHighlights() {
  return (
    <section className="py-14 sm:py-20 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Editorial Lead */}
          <div className="lg:col-span-5">
            <p className="text-xs font-bold text-[#1A4BB8] uppercase tracking-wider">
              Especialistas em Reposição e Manutenção
            </p>
            <h2 className="mt-2 text-[1.45rem] sm:text-4xl font-extrabold text-[#0B1F42] tracking-tight leading-tight text-balance break-words">
              TUDO EM PEÇAS PARA CLIMATIZADORES, VOCÊ ENCONTRA AQUI
            </h2>
            <p className="mt-4 sm:mt-5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Seja para substituir uma placa evaporativa ressecada, trocar um motor
              ou bomba queimada ou adquirir um climatizador novo, a Clima Solar
              atende você com agilidade.
            </p>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Nosso objetivo é manter seu equipamento operando com máxima vazão e
              economia durante todo o ano.
            </p>
          </div>

          {/* 4 Differentiators Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#F4F7FB] rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col hover:bg-white hover:border-[#1A4BB8]/40 hover:shadow-[0_14px_30px_-14px_rgba(11,31,66,0.14)] transition-all duration-200"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="w-11 h-11 rounded-xl bg-white border border-slate-200/80 text-[#1A4BB8] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-extrabold tabular-nums text-slate-400">
                      {item.number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#0B1F42] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
