import { useState, FormEvent, useEffect } from 'react';
import {
  Wrench,
  Clock,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  X,
  Check,
} from 'lucide-react';
import { useStoreConfig } from '../context/StoreConfigContext';
import { openWhatsAppExternal } from '../utils/whatsapp';
import { useToast } from './ToastProvider';
import { WhatsAppIcon } from './WhatsAppIcon';

type UrgencyLevel = 'urgente' | 'normal' | 'flexivel';
type EquipmentKind =
  | 'Industrial Rotoplast (Parede / Teto)'
  | 'Portátil Rotoplast'
  | 'Outra marca / Não sei informar';
type PreferredPeriod =
  | 'Qualquer horário'
  | 'Período da manhã'
  | 'Período da tarde';

const URGENCY_OPTIONS: Array<{
  id: UrgencyLevel;
  label: string;
  hint: string;
  whatsappLabel: string;
  icon: typeof AlertTriangle;
}> = [
  {
    id: 'urgente',
    label: 'Com urgência',
    hint: 'Equipamento parado / prioridade',
    whatsappLabel: 'URGENTE (equipamento parado / prioridade)',
    icon: AlertTriangle,
  },
  {
    id: 'normal',
    label: 'Esta semana',
    hint: 'Atendimento em prazo normal',
    whatsappLabel: 'Normal (esta semana)',
    icon: Clock,
  },
  {
    id: 'flexivel',
    label: 'Pode aguardar',
    hint: 'Agendamento flexível / preventiva',
    whatsappLabel: 'Pode esperar (agendamento flexível)',
    icon: CalendarClock,
  },
];

const DEFECT_QUICK_CHIPS = [
  'Não está ligando',
  'Não joga água / problema na bomba',
  'Vazamento de água',
  'Motor ou hélice parado / com barulho',
  'Painel ou controle não responde',
  'Troca de placas evaporativas e limpeza',
];

interface TechnicalVisitFormProps {
  idPrefix?: string;
  onSubmitted?: () => void;
}

export function TechnicalVisitForm({
  idPrefix = 'visit',
  onSubmitted,
}: TechnicalVisitFormProps) {
  const { showToast } = useToast();
  const { buildConfiguredWhatsAppUrl } = useStoreConfig();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [equipmentKind, setEquipmentKind] = useState<EquipmentKind>(
    'Industrial Rotoplast (Parede / Teto)'
  );
  const [modelHint, setModelHint] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('urgente');
  const [preferredPeriod, setPreferredPeriod] =
    useState<PreferredPeriod>('Qualquer horário');
  const [defect, setDefect] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);

  const isNameValid = name.trim().length >= 2;
  const isCityValid = city.trim().length >= 2;
  const isDefectValid = defect.trim().length >= 4;

  const handleToggleDefectChip = (chip: string) => {
    setDefect((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}; ${chip}`;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCity = city.trim();
    const trimmedDefect = defect.trim();

    if (trimmedName.length < 2) {
      const msg = 'Por favor, informe seu nome ou o nome da empresa.';
      setFormError(msg);
      showToast({ title: 'Campo obrigatório', description: msg, variant: 'warning' });
      return;
    }

    if (trimmedCity.length < 2) {
      const msg = 'Por favor, informe sua cidade ou bairro para o atendimento.';
      setFormError(msg);
      showToast({ title: 'Informe a localização', description: msg, variant: 'warning' });
      return;
    }

    if (trimmedDefect.length < 4) {
      const msg =
        'Por favor, descreva o defeito apresentado ou selecione uma das opções rápidas acima.';
      setFormError(msg);
      showToast({ title: 'Descreva o defeito', description: msg, variant: 'warning' });
      return;
    }

    setFormError('');
    const urgencyObj = URGENCY_OPTIONS.find((u) => u.id === urgency);
    const modelPart = modelHint.trim() ? ` (${modelHint.trim()})` : '';
    const phonePart = phone.trim() ? `\n• Telefone de contato: ${phone.trim()}` : '';

    const message = [
      'Olá! Gostaria de solicitar uma VISITA TÉCNICA pela Clima Solar:',
      `• Nome / Empresa: ${trimmedName}`,
      `• Cidade / Local: ${trimmedCity}${phonePart}`,
      `• Urgência: ${urgencyObj?.whatsappLabel ?? urgency}`,
      `• Equipamento: ${equipmentKind}${modelPart}`,
      `• Melhor horário: ${preferredPeriod}`,
      `• Defeito / Serviço: ${trimmedDefect}`,
    ].join('\n');

    const url = buildConfiguredWhatsAppUrl(message);
    setSubmittedUrl(url);
    openWhatsAppExternal(url);
    showToast({
      title: 'Visita técnica pronta no WhatsApp!',
      description: 'Se o WhatsApp não abriu automaticamente, use o link de confirmação abaixo.',
      variant: 'success',
    });
    onSubmitted?.();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
      {/* Name + City */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="flex items-center justify-between text-xs font-bold text-[#0B1F42] mb-1.5"
          >
            <span>Seu nome ou empresa *</span>
            {isNameValid && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#16A34A]">
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>Preenchido</span>
              </span>
            )}
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: João Silva / Mercado Central"
            className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-base sm:text-sm text-[#0B1F42] placeholder:text-[#52647C] focus:outline-none focus:ring-2 ${
              isNameValid
                ? 'bg-white border-[#22C55E] focus:border-[#16A34A] focus:ring-[#22C55E]/25'
                : 'bg-[#F2F6FC] border-[#C2D3E8] focus:bg-white focus:border-[#1A4BB8] focus:ring-[#1A4BB8]/20'
            }`}
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-city`}
            className="flex items-center justify-between text-xs font-bold text-[#0B1F42] mb-1.5"
          >
            <span>Cidade / Bairro *</span>
            {isCityValid && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#16A34A]">
                <Check className="w-3 h-3" aria-hidden="true" />
                <span>Preenchido</span>
              </span>
            )}
          </label>
          <input
            id={`${idPrefix}-city`}
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Ex.: Tangará da Serra – Jardim Europa"
            className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-base sm:text-sm text-[#0B1F42] placeholder:text-[#52647C] focus:outline-none focus:ring-2 ${
              isCityValid
                ? 'bg-white border-[#22C55E] focus:border-[#16A34A] focus:ring-[#22C55E]/25'
                : 'bg-[#F2F6FC] border-[#C2D3E8] focus:bg-white focus:border-[#1A4BB8] focus:ring-[#1A4BB8]/20'
            }`}
          />
        </div>
      </div>

      {/* Phone + Equipment Type + Preferred Period */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="block text-xs font-bold text-[#0B1F42] mb-1.5"
          >
            Telefone / WhatsApp (opcional)
          </label>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(65) 99999-9999"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-base sm:text-sm text-[#0B1F42] placeholder:text-[#52647C] focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/20"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-equipment`}
            className="block text-xs font-bold text-[#0B1F42] mb-1.5"
          >
            Tipo de climatizador
          </label>
          <select
            id={`${idPrefix}-equipment`}
            value={equipmentKind}
            onChange={(e) => setEquipmentKind(e.target.value as EquipmentKind)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-base sm:text-sm text-[#0B1F42] focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/20"
          >
            <option value="Industrial Rotoplast (Parede / Teto)">
              Industrial Rotoplast (Parede / Teto)
            </option>
            <option value="Portátil Rotoplast">Portátil Rotoplast</option>
            <option value="Outra marca / Não sei informar">
              Outra marca / Não sei informar
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-period`}
            className="block text-xs font-bold text-[#0B1F42] mb-1.5"
          >
            Melhor horário
          </label>
          <select
            id={`${idPrefix}-period`}
            value={preferredPeriod}
            onChange={(e) =>
              setPreferredPeriod(e.target.value as PreferredPeriod)
            }
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-base sm:text-sm text-[#0B1F42] focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/20"
          >
            <option value="Qualquer horário">Qualquer horário</option>
            <option value="Período da manhã">Período da manhã</option>
            <option value="Período da tarde">Período da tarde</option>
          </select>
        </div>
      </div>

      {/* Urgency Selector */}
      <div>
        <p className="block text-xs font-bold text-[#0B1F42] mb-2">
          Qual a urgência do atendimento? *
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {URGENCY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = urgency === opt.id;
            const isUrgent = opt.id === 'urgente';
            const isFlexible = opt.id === 'flexivel';
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setUrgency(opt.id)}
                aria-pressed={active}
                className={`min-h-[62px] p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                  active
                    ? isUrgent
                      ? 'bg-[#FFF7ED] border-[#EA580C] ring-2 ring-[#F97316]/40 text-[#7C2D12]'
                      : isFlexible
                        ? 'bg-[#F3EFFE] border-[#6D28D9] ring-2 ring-[#8B5CF6]/40 text-[#2E1065]'
                        : 'bg-[#1A4BB8] border-[#12378C] text-white shadow-sm'
                    : 'bg-[#F2F6FC] hover:bg-[#E7EFFA] border-[#C2D3E8] text-[#0B1F42]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    active
                      ? isUrgent
                        ? 'text-[#EA580C]'
                        : isFlexible
                          ? 'text-[#6D28D9]'
                          : 'text-[#F7B519]'
                      : 'text-[#1A4BB8]'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold leading-tight">
                    {opt.label}
                  </p>
                  <p
                    className={`text-[11px] leading-tight mt-0.5 ${
                      active && !isUrgent && !isFlexible
                        ? 'text-[#DCE8FA]'
                        : 'text-[#52647C]'
                    }`}
                  >
                    {opt.hint}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Model Input */}
      <div>
        <label
          htmlFor={`${idPrefix}-model`}
          className="block text-xs font-bold text-[#0B1F42] mb-1.5"
        >
          Modelo aproximado ou quantidade de aparelhos (opcional)
        </label>
        <input
          id={`${idPrefix}-model`}
          type="text"
          value={modelHint}
          onChange={(e) => setModelHint(e.target.value)}
          placeholder="Ex.: Roto 140 Touch, 2 unidades Roto 52, não sei o modelo..."
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-base sm:text-sm text-[#0B1F42] placeholder:text-[#52647C] focus:outline-none focus:bg-white focus:border-[#1A4BB8] focus:ring-2 focus:ring-[#1A4BB8]/20"
        />
      </div>

      {/* Defect Description + Interactive Quick Chips */}
      <div>
        <label
          htmlFor={`${idPrefix}-defect`}
          className="flex items-center justify-between text-xs font-bold text-[#0B1F42] mb-1.5"
        >
          <span>Qual o defeito apresentado ou serviço desejado? *</span>
          {isDefectValid && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#16A34A]">
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>Descrito</span>
            </span>
          )}
        </label>

        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {DEFECT_QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleToggleDefectChip(chip)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#FFF4CC] hover:bg-[#FFE699] border border-[#E5AD1B] text-[11px] font-bold text-[#0B1F42] transition-colors text-left"
            >
              + {chip}
            </button>
          ))}
        </div>

        <textarea
          id={`${idPrefix}-defect`}
          required
          rows={3}
          value={defect}
          onChange={(e) => setDefect(e.target.value)}
          placeholder="Descreva o que está acontecendo com o climatizador (ex.: parou de jogar água, faz barulho no motor, precisa trocar placas...)"
          className={`w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm text-[#0B1F42] placeholder:text-[#52647C] focus:outline-none focus:ring-2 ${
            isDefectValid
              ? 'bg-white border-[#22C55E] focus:border-[#16A34A] focus:ring-[#22C55E]/25'
              : 'bg-[#F2F6FC] border-[#C2D3E8] focus:bg-white focus:border-[#1A4BB8] focus:ring-[#1A4BB8]/20'
          }`}
        />
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 text-xs font-semibold text-[#7C2D12] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-3.5 py-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {submittedUrl && !formError && (
        <div
          role="status"
          className="flex items-start gap-2.5 text-xs text-[#064E3B] bg-[#ECFDF5] border border-[#86EFAC] rounded-xl px-3.5 py-3"
        >
          <CheckCircle2
            className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]"
            aria-hidden="true"
          />
          <div>
            <span>Solicitação de visita técnica montada! </span>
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
        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold tracking-wide transition-all duration-200 shadow-[0_6px_18px_rgba(22,163,74,0.28)] hover:shadow-[0_8px_22px_rgba(21,128,61,0.36)] hover:-translate-y-0.5 active:translate-y-0"
      >
        <WhatsAppIcon className="w-4 h-4 shrink-0" />
        <span>ENVIAR VISITA TÉCNICA NO WHATSAPP</span>
      </button>
    </form>
  );
}

interface TechnicalVisitModalProps {
  onClose: () => void;
}

export function TechnicalVisitModal({ onClose }: TechnicalVisitModalProps) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B1F42]/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-technical-visit-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-[#FBFDFF] rounded-2xl border border-[#C2D3E8] shadow-2xl overflow-y-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#F7B519] via-[#FFCA3A] to-[#1A4BB8]"
          aria-hidden="true"
        />

        <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-[#0B1F42] via-[#153B7A] to-[#1A4BB8] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-[#FFE28A] uppercase tracking-wider">
                Assistência Técnica Autorizada Rotoplast
              </p>
              <h2
                id="modal-technical-visit-title"
                className="text-base sm:text-xl font-extrabold text-white leading-tight"
              >
                Solicitar Visita Técnica no WhatsApp
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário de visita técnica"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-7">
          <TechnicalVisitForm idPrefix="modal-visit" />
        </div>
      </div>
    </div>
  );
}
