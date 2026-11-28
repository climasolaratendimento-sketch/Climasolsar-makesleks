import { Award, CreditCard, ShieldCheck } from 'lucide-react';

function BrazilMapOutlineIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 4.5 18 3.5l3.8 2.4 5.2 2.2 3.5 4.2-.8 4.4-3.1 3.6-1.9 4.5-3.4 4.1-2.6 3.6-2.4-.8.5-3.2-2.2-2.7-3.4-2.1-.6-3.8-3.8-2.9-2.4-3.1 1.6-3.4 4.2-1.8 1.5-3.2 1.8-.9Z" />
    </svg>
  );
}

const TRUST_ITEMS = [
  {
    id: 'entrega',
    title: 'ENTREGA GARANTIDA',
    subtitle: 'Para todo o Brasil',
    renderIcon: () => <BrazilMapOutlineIcon className="w-9 h-9 text-[#1A4BB8] shrink-0" />,
  },
  {
    id: 'seguro',
    title: 'SITE 100% SEGURO',
    subtitle: 'Seus dados estão protegidos',
    renderIcon: () => (
      <ShieldCheck
        className="w-9 h-9 text-[#1A4BB8] shrink-0"
        strokeWidth={1.7}
        aria-hidden="true"
      />
    ),
  },
  {
    id: 'pagamentos',
    title: 'PIX, CARTÃO E BOLETO',
    subtitle: 'Compra segura direto no site',
    renderIcon: () => (
      <CreditCard
        className="w-9 h-9 text-[#1A4BB8] shrink-0"
        strokeWidth={1.7}
        aria-hidden="true"
      />
    ),
  },
  {
    id: 'variedade',
    title: 'VARIEDADE DE PRODUTOS',
    subtitle: 'Climatizadores, peças e acessórios',
    renderIcon: () => (
      <Award
        className="w-9 h-9 text-[#1A4BB8] shrink-0"
        strokeWidth={1.7}
        aria-hidden="true"
      />
    ),
  },
];

export function StoreTrustBar() {
  return (
    <div
      aria-label="Garantias e diferenciais da loja"
      className="mt-6 rounded-2xl bg-slate-200/90 border border-slate-200/90 shadow-[0_6px_18px_rgba(11,31,66,0.04)] overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
        {TRUST_ITEMS.map((item) => (
          <div
            key={item.id}
            className="bg-white flex items-center justify-start lg:justify-center gap-3.5 px-5 py-4 sm:py-5"
          >
            {item.renderIcon()}
            <div className="min-w-0">
              <p className="text-xs sm:text-[13px] font-extrabold text-[#0B1F42] tracking-wide uppercase leading-tight">
                {item.title}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                {item.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
