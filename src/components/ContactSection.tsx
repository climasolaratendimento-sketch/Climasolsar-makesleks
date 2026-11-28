import { useState, FormEvent } from 'react';
import {
  MapPin,
  Phone,
  Clock,
  Navigation,
  CheckCircle2,
  Copy,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { COMPANY_INFO } from '../data/catalog';
import { useStoreConfig } from '../context/StoreConfigContext';
import { copyTextToClipboard, openWhatsAppExternal } from '../utils/whatsapp';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';

export function ContactSection() {
  const { showToast } = useToast();
  const { buildConfiguredWhatsAppUrl, defaultWhatsappUrl, whatsappDisplay } =
    useStoreConfig();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [interest, setInterest] = useState('Climatizadores Portáteis Rotoplast');
  const [details, setDetails] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'phone' | 'address' | null>(null);

  const isNameValid = name.trim().length >= 2;
  const isDetailsValid = details.trim().length >= 4;

  const handleCopy = async (field: 'phone' | 'address', value: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedField(field);
      showToast({
        title: field === 'phone' ? 'Telefone copiado!' : 'Endereço copiado!',
        description: value,
        variant: 'success',
      });
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2200);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDetails = details.trim();

    if (trimmedName.length < 2) {
      const msg = 'Por favor, informe seu nome para iniciar o atendimento.';
      setFormError(msg);
      showToast({ title: 'Campo obrigatório', description: msg, variant: 'warning' });
      return;
    }

    if (trimmedDetails.length < 4) {
      const msg =
        'Por favor, descreva brevemente o climatizador, peça ou acessório que você procura.';
      setFormError(msg);
      showToast({ title: 'Descreva sua necessidade', description: msg, variant: 'warning' });
      return;
    }

    setFormError('');
    const cityPart = city.trim() ? ` (${city.trim()})` : '';
    const message = `Olá! Meu nome é ${trimmedName}${cityPart}. Vim pelo site da Clima Solar e gostaria de consultar sobre ${interest}: ${trimmedDetails}`;
    const url = buildConfiguredWhatsAppUrl(message);
    setSubmittedUrl(url);
    openWhatsAppExternal(url);
    showToast({
      title: 'Consulta pronta no WhatsApp!',
      description: 'Caso a conversa não abra automaticamente, clique no link de confirmação.',
      variant: 'success',
    });
  };

  return (
    <section
      id="contato"
      className="scroll-mt-24 py-14 sm:py-20 bg-white border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#1A4BB8]">
            Contato e Localização
          </p>
          <h2 className="mt-2.5 text-[1.6rem] sm:text-4xl font-extrabold text-[#0B1F42] tracking-tight break-words">
            CLIMA SOLAR CLIMATIZADORES
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            Visite nossa loja em Tangará da Serra – MT ou fale diretamente com
            nossa equipe por telefone ou WhatsApp.
          </p>
        </div>

        <div className="mt-10 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Official Info + Direct Actions + Quick Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F4F7FB] border border-slate-200/90 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0B1F42] text-[#F7B519] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#0B1F42]">Endereço</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {COMPANY_INFO.address.full}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('address', COMPANY_INFO.address.full)}
                  aria-label="Copiar endereço da loja"
                  className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 transition-colors ${
                    copiedField === 'address'
                      ? 'bg-[#ECFDF5] border-[#22C55E] text-[#15803D]'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-[#0B1F42]'
                  }`}
                >
                  {copiedField === 'address' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#1A4BB8]" aria-hidden="true" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-start justify-between gap-3 pt-4 border-t border-slate-200/80">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#1A4BB8] text-white flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1F42]">
                      Telefone e WhatsApp
                    </h3>
                    <p className="mt-1 text-base font-extrabold text-[#0B1F42] tabular-nums">
                      {whatsappDisplay}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('phone', whatsappDisplay)}
                  aria-label="Copiar telefone da loja"
                  className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 transition-colors ${
                    copiedField === 'phone'
                      ? 'bg-[#ECFDF5] border-[#22C55E] text-[#15803D]'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-[#0B1F42]'
                  }`}
                >
                  {copiedField === 'phone' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#1A4BB8]" aria-hidden="true" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-start gap-3.5 pt-4 border-t border-slate-200/80">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#1A4BB8] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0B1F42]">
                    Horário de funcionamento
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    Horário comercial a confirmar diretamente com a empresa pelo
                    WhatsApp ou telefone.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={defaultWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:col-span-2 min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-[13px] font-bold tracking-wide transition-all duration-200 whitespace-nowrap shadow-[0_6px_18px_rgba(22,163,74,0.24)] hover:-translate-y-0.5 active:translate-y-0"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>COMPRAR PELO WHATSAPP</span>
                </a>

                <a
                  href={COMPANY_INFO.phoneHref}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1F42] text-xs font-bold tracking-wide transition-colors duration-200 whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0 text-[#1A4BB8]" aria-hidden="true" />
                  <span>LIGAR AGORA</span>
                </a>

                <a
                  href={COMPANY_INFO.mapsDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#F7B519] hover:bg-[#FFCA3A] text-[#0B1F42] text-xs font-extrabold tracking-wide transition-colors duration-200 whitespace-nowrap"
                >
                  <Navigation
                    className="w-3.5 h-3.5 shrink-0 text-[#0B1F42]"
                    aria-hidden="true"
                  />
                  <span>COMO CHEGAR</span>
                </a>
              </div>
            </div>

            {/* Structured WhatsApp Inquiry Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 shadow-[0_14px_34px_rgba(11,31,66,0.06)] space-y-4"
            >
              <div>
                <h3 className="text-lg font-extrabold text-[#0B1F42]">
                  Envie sua consulta pelo WhatsApp
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Preencha os campos abaixo para iniciar o atendimento já com
                  sua necessidade descrita.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="flex items-center justify-between text-xs font-bold text-[#0B1F42] mb-1.5"
                  >
                    <span>Seu nome *</span>
                    {isNameValid && (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                    )}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nome completo"
                    className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-base sm:text-sm text-[#0B1F42] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      isNameValid
                        ? 'bg-white border-[#22C55E] focus:border-[#16A34A] focus:ring-[#22C55E]/25'
                        : 'bg-[#F4F7FB] border-slate-200 focus:bg-white focus:border-[#1A4BB8] focus:ring-[#1A4BB8]/15'
                    }`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-city"
                    className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                  >
                    Cidade / Região
                  </label>
                  <input
                    id="contact-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex.: Tangará da Serra"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F4F7FB] text-base sm:text-sm text-[#0B1F42] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-interest"
                  className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                >
                  Categoria de interesse
                </label>
                <select
                  id="contact-interest"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F4F7FB] text-base sm:text-sm text-[#0B1F42] focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/15"
                >
                  <option value="Climatizadores Portáteis Rotoplast">
                    Climatizadores Portáteis
                  </option>
                  <option value="Climatizadores Industriais Rotoplast">
                    Climatizadores Industriais
                  </option>
                  <option value="Placas Evaporativas Evapor Clima">
                    Placas Evaporativas Evapor Clima
                  </option>
                  <option value="Motores">Motores</option>
                  <option value="Bombas de Água">Bombas de Água</option>
                  <option value="Hélices e Ventiladores">
                    Hélices e Ventiladores
                  </option>
                  <option value="Peças Elétricas e Eletrônicas">
                    Peças Elétricas e Eletrônicas
                  </option>
                  <option value="Filtros e Colmeias">Filtros e Colmeias</option>
                  <option value="Acessórios e Peças de Reposição">
                    Acessórios e Peças de Reposição
                  </option>
                  <option value="Orçamento Geral">Orçamento Geral</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-details"
                  className="flex items-center justify-between text-xs font-bold text-[#0B1F42] mb-1.5"
                >
                  <span>O que você procura? *</span>
                  {isDetailsValid && (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  )}
                </label>
                <textarea
                  id="contact-details"
                  required
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Informe o climatizador, peça de reposição ou dúvida..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm text-[#0B1F42] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    isDetailsValid
                      ? 'bg-white border-[#22C55E] focus:border-[#16A34A] focus:ring-[#22C55E]/25'
                      : 'bg-[#F4F7FB] border-slate-200 focus:bg-white focus:border-[#1A4BB8] focus:ring-[#1A4BB8]/15'
                  }`}
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs font-semibold text-[#7C2D12] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-3 py-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {submittedUrl && !formError && (
                <div
                  role="status"
                  className="flex items-start gap-2 text-xs text-[#064E3B] bg-[#ECFDF5] border border-[#86EFAC] rounded-xl px-3 py-2.5"
                >
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]"
                    aria-hidden="true"
                  />
                  <div>
                    <span>Mensagem preparada! </span>
                    <a
                      href={submittedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold underline"
                    >
                      Clique aqui caso o WhatsApp não tenha aberto automaticamente.
                    </a>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#0B1F42] hover:bg-[#1A4BB8] text-white text-sm font-bold tracking-wide transition-all duration-200 shadow-[0_8px_20px_rgba(11,31,66,0.2)] hover:-translate-y-0.5 active:translate-y-0"
              >
                <span className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                </span>
                <span>SOLICITAR ORÇAMENTO</span>
              </button>
            </form>
          </div>

          {/* Right Column: Embedded Google Maps */}
          <div className="lg:col-span-7 flex">
            <div className="w-full rounded-3xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-[0_14px_34px_rgba(11,31,66,0.08)] h-[320px] sm:h-[420px] lg:h-full lg:min-h-[620px]">
              <iframe
                title="Mapa de localização da Clima Solar Climatizadores em Tangará da Serra – MT"
                src={COMPANY_INFO.mapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
