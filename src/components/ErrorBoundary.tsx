import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { COMPANY_INFO } from '../data/catalog';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Error handled smoothly via fallback UI without polluting console
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#E2EBF6] text-[#0B1F42] flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-[#FBFDFF] border border-[#C2D3E8] shadow-xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] text-[#EA580C] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0B1F42]">
              Ops! Algo não carregou como esperado
            </h1>
            <p className="text-sm text-[#384B65] leading-relaxed">
              Você pode recarregar a página ou falar diretamente com a equipe da
              Clima Solar pelo WhatsApp.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#1A4BB8] hover:bg-[#12378C] text-white text-xs font-extrabold transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Recarregar página</span>
              </button>
              <a
                href={COMPANY_INFO.defaultWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Abrir WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
