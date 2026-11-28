import { useState, useEffect } from 'react';
import { ArrowUp, MessageSquare } from 'lucide-react';
import { useStoreConfig } from '../context/StoreConfigContext';
import { WhatsAppIcon } from './WhatsAppIcon';

interface FloatingWhatsAppProps {
  onOpenChat?: () => void;
}

export function FloatingWhatsApp({ onOpenChat }: FloatingWhatsAppProps) {
  const { defaultWhatsappUrl, aiChatAvailable } = useStoreConfig();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Voltar ao topo da página"
          className="w-11 h-11 rounded-[12px] bg-[#F7B519] hover:bg-[#FFCA3A] border border-[#D99B0E] text-[#0B1F42] shadow-[0_6px_18px_rgba(11,31,66,0.22)] flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4BB8]"
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {aiChatAvailable && onOpenChat && (
        <button
          type="button"
          onClick={onOpenChat}
          aria-label="Abrir chat para tirar dúvidas"
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] bg-[#0B1F42] hover:bg-[#1A4BB8] text-white shadow-[0_8px_24px_rgba(11,31,66,0.32)] border border-white/20 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F7B519]"
        >
          <MessageSquare className="w-4 h-4 text-[#F7B519] shrink-0" aria-hidden="true" />
          <span className="text-xs font-extrabold tracking-wide whitespace-nowrap">
            TIRAR DÚVIDAS
          </span>
        </button>
      )}

      <a
        href={defaultWhatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Comprar ou solicitar atendimento com a Clima Solar pelo WhatsApp"
        className="min-h-[44px] inline-flex items-center gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white shadow-[0_8px_24px_rgba(11,31,66,0.32)] border border-white/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#16A34A]"
      >
        <WhatsAppIcon className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline text-xs font-bold tracking-wide whitespace-nowrap">
          WHATSAPP
        </span>
      </a>
    </div>
  );
}
