import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'warning' | 'info';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant }: Omit<ToastItem, 'id'>) => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-20 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.variant === 'success';
          const isWarning = toast.variant === 'warning';

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto rounded-2xl border p-3.5 shadow-[0_12px_28px_rgba(11,31,66,0.2)] flex items-start gap-3 transition-all duration-200 ${
                isSuccess
                  ? 'bg-[#ECFDF5] border-[#22C55E] text-[#064E3B]'
                  : isWarning
                    ? 'bg-[#FFF7ED] border-[#F97316] text-[#7C2D12]'
                    : 'bg-[#F3EFFE] border-[#8B5CF6] text-[#2E1065]'
              }`}
            >
              <span className="shrink-0 mt-0.5">
                {isSuccess && (
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A]" aria-hidden="true" />
                )}
                {isWarning && (
                  <AlertTriangle className="w-5 h-5 text-[#EA580C]" aria-hidden="true" />
                )}
                {!isSuccess && !isWarning && (
                  <Info className="w-5 h-5 text-[#6D28D9]" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-extrabold leading-snug">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs opacity-90 mt-0.5 leading-snug">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Fechar notificação"
                className="p-1 rounded-lg opacity-70 hover:opacity-100 transition-opacity shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
    };
  }
  return ctx;
}
