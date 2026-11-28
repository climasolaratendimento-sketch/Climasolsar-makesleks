import { Wrench, ShieldCheck, MapPin, Clock } from 'lucide-react';
import { TechnicalVisitForm } from './TechnicalVisitForm';

export function TechnicalVisitSection() {
  return (
    <section
      id="visita-tecnica"
      className="scroll-mt-24 py-14 sm:py-20 bg-[#F4F7FB]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Service Overview & Authorized Support */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-bold text-[#1A4BB8] uppercase tracking-wider">
                Assistência Técnica e Manutenção
              </p>

              <h2 className="mt-2 text-[1.55rem] sm:text-4xl font-extrabold text-[#0B1F42] tracking-tight leading-tight text-balance break-words">
                SOLICITE UMA VISITA TÉCNICA
              </h2>

              <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Seu climatizador apresentou algum defeito, perdeu vazão ou
                precisa de manutenção preventiva? Preencha os dados ao lado e
                sua solicitação vai direto para o WhatsApp da nossa equipe técnica.
              </p>
            </div>

            {/* Service Highlights Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#07142B] via-[#0E2756] to-[#173E85] text-white p-6 sm:p-7 shadow-[0_18px_40px_-14px_rgba(7,20,43,0.38)] space-y-4">
              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-[#F7B519] uppercase tracking-wider">
                    Autorizada Rotoplast
                  </p>
                  <h3 className="text-base font-extrabold text-white">
                    Diagnóstico e reposição com peças originais
                  </h3>
                </div>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200/90">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#F7B519] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Manutenção corretiva em placas eletrônicas, motores, bombas,
                    hélices, boias e válvulas.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Wrench className="w-4 h-4 text-[#F7B519] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Limpeza geral, higienização de reservatório e troca de
                    colmeias evaporativas Evapor Clima.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#F7B519] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Atendimento técnico em Tangará da Serra – MT e cidades da
                    região conforme agendamento.
                  </span>
                </li>
              </ul>

              <div className="pt-3 border-t border-white/15 flex items-center gap-2 text-xs font-medium text-[#FFE28A]">
                <Clock className="w-4 h-4 text-[#F7B519] shrink-0" aria-hidden="true" />
                <span>Prioridade configurável: informe se há urgência no formulário</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Technical Visit WhatsApp Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-8 shadow-[0_18px_40px_-16px_rgba(11,31,66,0.12)]">
              <div className="border-b border-slate-100 pb-4 mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1F42]">
                    Agendamento rápido via WhatsApp
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500">
                    Informe o defeito, sua cidade e o nível de urgência para agilizar o retorno da nossa equipe.
                  </p>
                </div>
                <span className="text-[11px] font-bold text-[#16A34A]">
                  Atendimento direto
                </span>
              </div>

              <TechnicalVisitForm idPrefix="section-visit" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
