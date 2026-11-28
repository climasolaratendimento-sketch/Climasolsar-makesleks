import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  X,
  Send,
  MessageSquare,
  RotateCcw,
  Compass,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { useStoreConfig } from '../context/StoreConfigContext';
import { WhatsAppIcon } from './WhatsAppIcon';

interface GroundingSource {
  title: string;
  url: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  sources?: GroundingSource[];
}

interface SupportBotWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenConsultant: () => void;
}

const STARTER_QUESTIONS = [
  'Qual climatizador atende um galpão de 200 m²?',
  'Climatizador vs ar-condicionado: qual economiza mais?',
  'A bomba não puxa água — como diagnosticar?',
  'Qual placa evaporativa serve no Roto 140?',
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Olá! Sou o especialista com IA da Clima Solar. Posso dimensionar seu ambiente em m², consultar peças e modelos Rotoplast no catálogo, ajudar em diagnósticos de defeitos ou responder dúvidas técnicas e climáticas em tempo real. Como posso ajudar?',
};

export function SupportBotWidget({
  isOpen,
  onClose,
  onOpenConsultant,
}: SupportBotWidgetProps) {
  const { aiChatAvailable, buildConfiguredWhatsAppUrl } = useStoreConfig();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading, error, isOpen]);

  if (!isOpen || !aiChatAvailable) return null;

  const sendQuestion = async (rawText: string) => {
    const clean = rawText.trim().slice(0, 600);
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextThread = [...messages, userMsg];
    setMessages(nextThread);
    setInput('');
    setError('');
    setLoading(true);

    // Send only real conversation turns (excluding static welcome greeting)
    const apiMessages = nextThread
      .filter((m) => m.id !== 'welcome')
      .slice(-14)
      .map((m) => ({ role: m.role, text: m.text }));

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ messages: apiMessages }),
      });

      let data: { reply?: string; sources?: GroundingSource[]; error?: string } = {};
      try {
        data = (await res.json()) as {
          reply?: string;
          sources?: GroundingSource[];
          error?: string;
        };
      } catch {
        data = {};
      }

      if (!res.ok || !data.reply) {
        setError(
          data.error ||
            'Não foi possível obter resposta agora. Fale conosco pelo WhatsApp.'
        );
        return;
      }

      const validSources = Array.isArray(data.sources)
        ? data.sources.filter((s) => {
            if (!s || typeof s.url !== 'string') return false;
            try {
              const parsed = new URL(s.url);
              return parsed.protocol === 'https:' || parsed.protocol === 'http:';
            } catch {
              return false;
            }
          })
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply!,
          ...(validSources.length > 0 ? { sources: validSources } : {}),
        },
      ]);
    } catch {
      setError(
        'O atendimento demorou para responder ou houve falha na conexão. Você pode tentar novamente ou falar direto no WhatsApp.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const lastUserQuestion = [...messages]
    .reverse()
    .find((m) => m.role === 'user')?.text;
  const whatsappFallbackUrl = buildConfiguredWhatsAppUrl(
    lastUserQuestion
      ? `Olá! Vim pelo site da Clima Solar e gostaria de tirar esta dúvida: ${lastUserQuestion}`
      : 'Olá! Vim pelo site da Clima Solar e gostaria de tirar uma dúvida com um atendente.'
  );

  return (
    <div
      className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 z-50 sm:w-[390px] h-[540px] max-h-[84dvh] rounded-2xl bg-white border border-slate-200 shadow-[0_24px_60px_-14px_rgba(7,20,43,0.45)] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="false"
      aria-labelledby="support-bot-title"
    >
      {/* Header */}
      <div className="bg-[#0B1F42] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="support-bot-title"
              className="text-sm font-extrabold tracking-tight truncate"
            >
              Atendimento Clima Solar
            </h2>
            <p className="text-[11px] text-slate-300 truncate">
              IA conectada ao catálogo, cálculo térmico e pesquisa
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMessages([WELCOME_MESSAGE]);
              setError('');
            }}
            aria-label="Reiniciar conversa"
            title="Nova conversa"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar chat de dúvidas"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto bg-[#F4F7FB] p-3.5 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-[#1A4BB8] text-white rounded-br-sm font-medium'
                  : 'bg-white border border-slate-200 text-[#0B1F42] rounded-bl-sm shadow-2xs'
              }`}
            >
              {msg.text.split('\n').map((line, lineIdx) => {
                const trimmed = line.trim();
                const isHeading = /^#{1,4}\s+/.test(trimmed);
                const isBullet = /^[-*]\s+/.test(trimmed);
                const cleanLine = isHeading
                  ? trimmed.replace(/^#{1,4}\s+/, '')
                  : isBullet
                    ? `• ${trimmed.replace(/^[-*]\s+/, '')}`
                    : line;

                const renderedParts = cleanLine
                  .split(/(\*\*[^*]+\*\*)/g)
                  .map((part, idx) =>
                    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
                      <strong key={idx} className="font-extrabold">
                        {part.slice(2, -2)}
                      </strong>
                    ) : (
                      <span key={idx}>{part}</span>
                    )
                  );

                if (isHeading) {
                  return (
                    <div key={lineIdx} className="font-extrabold text-[#0B1F42] mt-1.5 mb-0.5">
                      {renderedParts}
                    </div>
                  );
                }
                if (!trimmed) {
                  return <div key={lineIdx} className="h-1.5" />;
                }
                return (
                  <div key={lineIdx} className={isBullet ? 'pl-1.5' : undefined}>
                    {renderedParts}
                  </div>
                );
              })}
              {msg.role === 'model' && msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Fontes consultadas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 max-w-full px-2 py-0.5 rounded-md bg-[#F4F7FB] hover:bg-[#E8F0FE] text-[10px] font-semibold text-[#1A4BB8] border border-slate-200 transition-colors"
                      >
                        <span className="truncate max-w-[180px]">{src.title}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Quick Starter Chips on first turn */}
        {messages.length === 1 && !loading && (
          <div className="pt-1 space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 px-0.5">
              Perguntas rápidas:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  className="text-left text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFF4CC] border border-slate-200 hover:border-[#E5AD1B] text-[#0B1F42] transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="flex justify-start" aria-live="polite">
            <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm bg-white border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0B1F42] shadow-2xs">
              <span
                className="relative w-7 h-7 rounded-full bg-[#F4F7FB] border border-slate-200/90 flex items-center justify-center shrink-0 shadow-inner"
                aria-hidden="true"
              >
                {/* Static outer shroud & airflow ring */}
                <svg
                  viewBox="0 0 48 48"
                  className="absolute inset-0 w-full h-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle
                    cx="24"
                    cy="24"
                    r="21"
                    stroke="#CBD5E1"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="18.2"
                    stroke="#E2E8F0"
                    strokeWidth="0.9"
                    strokeDasharray="2.5 2.5"
                  />
                </svg>

                {/* Spinning 6-blade evaporative cooler impeller */}
                <svg
                  viewBox="0 0 48 48"
                  className="w-6 h-6 animate-[spin_0.95s_linear_infinite] motion-reduce:animate-none"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                    <g key={deg} transform={`rotate(${deg} 24 24)`}>
                      <path
                        d="M24 20.5C24.8 14.2 28.4 8.8 33.4 7.8C36.6 7.2 38.4 9.6 36.6 12.6C34.4 16.2 30.2 18.8 25.8 21.3Z"
                        fill="#1A4BB8"
                      />
                      <path
                        d="M24.4 20.2C25.5 14.8 28.6 10.2 33.1 8.8C34.4 8.4 35.5 8.7 36.1 9.5C32.4 10.7 28.4 15.1 25.4 20.8Z"
                        fill="#38BDF8"
                        opacity="0.7"
                      />
                    </g>
                  ))}
                  <circle
                    cx="24"
                    cy="24"
                    r="5.6"
                    fill="#0B1F42"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                  <circle cx="24" cy="24" r="2.2" fill="#F7B519" />
                </svg>
              </span>
              <span>Analisando sua dúvida...</span>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FFF7ED] border border-[#FDBA74] p-3 text-xs text-[#9A3412] flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div ref={listEndRef} />
      </div>

      {/* Quick Handoff Bar */}
      <div className="bg-white border-t border-slate-100 px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] shrink-0">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenConsultant();
          }}
          className="inline-flex items-center gap-1 font-bold text-[#1A4BB8] hover:underline"
        >
          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Consultor de Ambiente</span>
        </button>

        <a
          href={whatsappFallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-extrabold text-[#16A34A] hover:underline"
        >
          <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Falar no WhatsApp</span>
        </a>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border-t border-slate-200 p-2.5 flex items-center gap-2 shrink-0"
      >
        <label htmlFor="support-bot-input" className="sr-only">
          Digite sua dúvida
        </label>
        <input
          id="support-bot-input"
          type="text"
          maxLength={600}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pergunte qualquer dúvida técnica ou de compra..."
          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-[#F4F7FB] focus:bg-white text-xs sm:text-sm font-medium text-[#0B1F42] focus:outline-none focus:border-[#1A4BB8]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Enviar pergunta"
          className="w-11 h-[42px] rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
