import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  X,
  Lock,
  Settings,
  Truck,
  Package,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Search,
  LogOut,
  CreditCard,
  PackageCheck,
  RefreshCw,
} from 'lucide-react';
import { CATALOG_ITEMS } from '../data/catalog';
import {
  useStoreConfig,
  type ShippingProviderId,
} from '../context/StoreConfigContext';
import type { OrderReceipt } from '../context/CartContext';
import {
  formatBRL,
  formatCep,
  resolveProductLogistics,
  type ProductOverride,
} from '../utils/productLogistics';
import {
  DEFAULT_PAYMENT_CONFIG,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  type OrderStatusId,
  type PaymentConfigPublic,
  type PaymentProviderId,
} from '../utils/paymentUtils';
import { useToast } from './ToastProvider';

interface AdminStatusResponse {
  configured: boolean;
  envLocked: boolean;
  shippingCredentialsStatus: {
    melhor_envio: boolean;
    frenet: boolean;
    correios: boolean;
  };
  paymentCredentialsStatus?: {
    mercado_pago: boolean;
    asaas: boolean;
  };
}

interface CustomCarrierRule {
  id: string;
  name: string;
  service: string;
  ufList: string[];
  minWeightKg: number;
  maxWeightKg: number;
  basePrice: number;
  pricePerKg: number;
  estimatedDays: number;
  active: boolean;
}

interface AdminSettingsPayload {
  whatsappNumber: string;
  whatsappDisplay: string;
  originCep: string;
  shippingProvider: ShippingProviderId;
  customCarriers: CustomCarrierRule[];
  productOverrides: Record<string, ProductOverride>;
  paymentConfig?: PaymentConfigPublic;
}

interface AdminSettingsModalProps {
  onClose: () => void;
}

type AdminTab = 'loja' | 'frete' | 'pagamentos' | 'pedidos' | 'produtos';

export function AdminSettingsModal({ onClose }: AdminSettingsModalProps) {
  const { refreshConfig } = useStoreConfig();
  const { showToast } = useToast();

  // Admin token stays in React memory only (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('loja');
  const [saving, setSaving] = useState(false);

  // Store & Freight Form State
  const [whatsappInput, setWhatsappInput] = useState('');
  const [originCepInput, setOriginCepInput] = useState('');
  const [providerInput, setProviderInput] =
    useState<ShippingProviderId>('none');
  const [customCarriers, setCustomCarriers] = useState<CustomCarrierRule[]>([]);
  const [productOverrides, setProductOverrides] = useState<
    Record<string, ProductOverride>
  >({});
  const [paymentConfigInput, setPaymentConfigInput] =
    useState<PaymentConfigPublic>(DEFAULT_PAYMENT_CONFIG);

  // Admin Orders Tab State
  const [ordersList, setOrdersList] = useState<OrderReceipt[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [updatingOrderCode, setUpdatingOrderCode] = useState<string | null>(null);

  // Product Override Editor State
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(
    CATALOG_ITEMS[0]?.id ?? ''
  );
  const [editPrice, setEditPrice] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editWidth, setEditWidth] = useState('');
  const [editLength, setEditLength] = useState('');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: AdminStatusResponse) => setStatus(data))
      .catch(() => {
        setAuthError('Não foi possível consultar o servidor administrativo.');
      });

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const loadProtectedSettings = async (token: string) => {
    const res = await fetch('/api/admin/settings', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      setAuthToken(null);
      setAuthError('Sessão expirada. Entre novamente.');
      return;
    }
    const data = (await res.json()) as {
      settings: AdminSettingsPayload;
      shippingCredentialsStatus: AdminStatusResponse['shippingCredentialsStatus'];
      paymentCredentialsStatus?: AdminStatusResponse['paymentCredentialsStatus'];
    };

    setWhatsappInput(data.settings.whatsappNumber);
    setOriginCepInput(data.settings.originCep);
    setProviderInput(data.settings.shippingProvider);
    setCustomCarriers(data.settings.customCarriers);
    setProductOverrides(data.settings.productOverrides);
    if (data.settings.paymentConfig) {
      setPaymentConfigInput(data.settings.paymentConfig);
    }
    setStatus((prev) =>
      prev
        ? {
            ...prev,
            shippingCredentialsStatus: data.shippingCredentialsStatus,
            paymentCredentialsStatus: data.paymentCredentialsStatus,
          }
        : null
    );
  };

  const loadOrders = async (token: string) => {
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { orders?: OrderReceipt[] };
        setOrdersList(Array.isArray(data.orders) ? data.orders : []);
      }
    } catch {
      // ignore transient error
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (
    orderCode: string,
    nextStatus: OrderStatusId
  ) => {
    if (!authToken) return;
    setUpdatingOrderCode(orderCode);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderCode)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data = (await res.json()) as { order?: OrderReceipt; error?: string };
      if (!res.ok || !data.order) {
        showToast({
          title: 'Erro ao atualizar pedido',
          description: data.error || 'Tente novamente.',
          variant: 'warning',
        });
        return;
      }
      setOrdersList((prev) =>
        prev.map((o) => (o.orderCode === orderCode ? data.order! : o))
      );
      showToast({
        title: `Pedido ${orderCode} atualizado!`,
        description: ORDER_STATUS_META[nextStatus].label,
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Erro de comunicação',
        description: 'Não foi possível atualizar o pedido.',
        variant: 'warning',
      });
    } finally {
      setUpdatingOrderCode(null);
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!status) return;

    setAuthLoading(true);
    setAuthError('');
    const endpoint = status.configured ? '/api/admin/login' : '/api/admin/claim';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Não foi possível autenticar.');
        return;
      }

      setAuthToken(data.token);
      setPasscodeInput('');
      setStatus((prev) => (prev ? { ...prev, configured: true } : prev));
      await loadProtectedSettings(data.token);
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSaving(true);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          whatsappNumber: whatsappInput,
          originCep: originCepInput,
          shippingProvider: providerInput,
          customCarriers,
          paymentConfig: paymentConfigInput,
        }),
      });
      const data = (await res.json()) as {
        settings?: AdminSettingsPayload;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        showToast({
          title: 'Erro ao salvar',
          description: data.error || 'Verifique os dados informados.',
          variant: 'warning',
        });
        return;
      }

      setWhatsappInput(data.settings.whatsappNumber);
      setOriginCepInput(data.settings.originCep);
      setProviderInput(data.settings.shippingProvider);
      setCustomCarriers(data.settings.customCarriers);
      if (data.settings.paymentConfig) {
        setPaymentConfigInput(data.settings.paymentConfig);
      }
      await refreshConfig();

      showToast({
        title: 'Configurações salvas!',
        description: 'Loja, frete e formas de pagamento atualizados.',
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Erro de comunicação',
        description: 'Não foi possível salvar no servidor.',
        variant: 'warning',
      });
    } finally {
      setSaving(false);
    }
  };

  const selectedProduct = useMemo(
    () =>
      CATALOG_ITEMS.find((p) => p.id === selectedProductId) ?? CATALOG_ITEMS[0],
    [selectedProductId]
  );

  useEffect(() => {
    if (!selectedProduct) return;
    const ov = productOverrides[selectedProduct.id];
    setEditPrice(ov?.price ? String(ov.price) : '');
    setEditCode(ov?.code ?? '');
    setEditWeight(ov?.weightKg ? String(ov.weightKg) : '');
    setEditHeight(ov?.heightCm ? String(ov.heightCm) : '');
    setEditWidth(ov?.widthCm ? String(ov.widthCm) : '');
    setEditLength(ov?.lengthCm ? String(ov.lengthCm) : '');
  }, [selectedProduct, productOverrides]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return CATALOG_ITEMS;
    return CATALOG_ITEMS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        (p.model && p.model.toLowerCase().includes(q))
    );
  }, [productSearch]);

  const handleSaveProductOverride = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken || !selectedProduct) return;
    setSaving(true);

    try {
      const res = await fetch('/api/admin/product-override', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          override: {
            price: editPrice.trim() ? Number(editPrice.replace(',', '.')) : null,
            code: editCode.trim(),
            weightKg: editWeight.trim()
              ? Number(editWeight.replace(',', '.'))
              : null,
            heightCm: editHeight.trim()
              ? Number(editHeight.replace(',', '.'))
              : null,
            widthCm: editWidth.trim()
              ? Number(editWidth.replace(',', '.'))
              : null,
            lengthCm: editLength.trim()
              ? Number(editLength.replace(',', '.'))
              : null,
          },
        }),
      });

      const data = (await res.json()) as {
        productOverrides?: Record<string, ProductOverride>;
        error?: string;
      };
      if (!res.ok || !data.productOverrides) {
        showToast({
          title: 'Erro ao salvar produto',
          description: data.error || 'Dados inválidos.',
          variant: 'warning',
        });
        return;
      }

      setProductOverrides(data.productOverrides);
      await refreshConfig();
      showToast({
        title: 'Item atualizado!',
        description: `${selectedProduct.name} atualizado com sucesso.`,
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Erro de conexão',
        description: 'Não foi possível salvar os dados do item.',
        variant: 'warning',
      });
    } finally {
      setSaving(false);
    }
  };

  const addCarrierRule = () => {
    setCustomCarriers((prev) => [
      ...prev,
      {
        id: `tr-${Date.now()}`,
        name: '',
        service: 'Rodoviário',
        ufList: ['MT'],
        minWeightKg: 0,
        maxWeightKg: 300,
        basePrice: 0,
        pricePerKg: 0,
        estimatedDays: 3,
        active: true,
      },
    ]);
  };

  const selectedResolvedLogistics = selectedProduct
    ? resolveProductLogistics(selectedProduct, productOverrides[selectedProduct.id])
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B1F42]/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-settings-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#FBFDFF] rounded-2xl border border-[#C2D3E8] shadow-2xl overflow-y-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#F7B519] via-[#FFCA3A] to-[#1A4BB8]" />

        {/* Header */}
        <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-[#0B1F42] via-[#153B7A] to-[#1A4BB8] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#F7B519] text-[#0B1F42] flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-[#FFE28A] uppercase tracking-wider">
                Painel da Loja Clima Solar
              </p>
              <h2
                id="admin-settings-title"
                className="text-base sm:text-xl font-extrabold text-white leading-tight truncate"
              >
                Configurações de WhatsApp, Frete e Peças
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authToken && (
              <button
                type="button"
                onClick={() => {
                  const currentToken = authToken;
                  setAuthToken(null);
                  void fetch('/api/admin/logout', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${currentToken}` },
                  }).catch(() => {
                    // Best-effort token revocation
                  });
                }}
                aria-label="Sair do painel"
                title="Sair"
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/22 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar configurações"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 flex items-center justify-center"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7">
          {!authToken ? (
            <form onSubmit={handleAuthSubmit} className="max-w-md mx-auto space-y-4 py-4">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-[#FFF4CC] border border-[#E5AD1B] text-[#0B1F42] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[#0B1F42]">
                    {status?.configured === false
                      ? 'Primeiro acesso: defina uma senha'
                      : 'Acesso administrativo protegido'}
                  </h3>
                  <p className="text-xs text-[#384B65]">
                    {status?.configured === false
                      ? 'Crie uma senha para proteger as configurações de WhatsApp, frete e preços da loja.'
                      : 'Informe a senha administrativa configurada para gerenciar a loja.'}
                  </p>
                </div>
              </div>

              <div>
                  <label
                  htmlFor="admin-passcode"
                  className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                >
                  {status?.configured === false
                    ? 'Senha administrativa (mín. 8 caracteres)'
                    : 'Senha administrativa'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  minLength={status?.configured ? 1 : 8}
                  maxLength={128}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Digite a senha..."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-base sm:text-sm text-[#0B1F42] focus:outline-none focus:bg-white focus:border-[#1A4BB8]"
                />
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] text-xs font-semibold text-[#7C2D12] flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || !status}
                className="w-full min-h-[46px] rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] disabled:opacity-60 text-white text-sm font-extrabold tracking-wide transition-colors"
              >
                {authLoading
                  ? 'Verificando...'
                  : status?.configured === false
                    ? 'Criar senha e entrar'
                    : 'Entrar no painel'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Tabs */}
              <div
                role="tablist"
                className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-[#EEF4FC] border border-[#C2D3E8]"
              >
                {[
                  { id: 'loja' as const, label: 'Loja e WhatsApp', icon: Settings },
                  { id: 'frete' as const, label: 'Frete', icon: Truck },
                  { id: 'pagamentos' as const, label: 'Pagamentos', icon: CreditCard },
                  { id: 'pedidos' as const, label: 'Pedidos do Site', icon: PackageCheck },
                  { id: 'produtos' as const, label: 'Preços e Medidas', icon: Package },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveTab(t.id);
                        if (t.id === 'pedidos' && authToken) {
                          void loadOrders(authToken);
                        }
                      }}
                      className={`min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#F7B519] text-[#0B1F42] shadow-xs'
                          : 'text-[#384B65] hover:bg-white hover:text-[#0B1F42]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Loja & WhatsApp */}
              {activeTab === 'loja' && (
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="cfg-whatsapp"
                        className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                      >
                        WhatsApp Comercial da Empresa
                      </label>
                      <input
                        id="cfg-whatsapp"
                        type="text"
                        value={whatsappInput}
                        onChange={(e) => setWhatsappInput(e.target.value)}
                        placeholder="5565996447950"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:bg-white focus:border-[#1A4BB8]"
                      />
                      <p className="mt-1 text-[11px] text-[#52647C]">
                        Usado automaticamente em todos os botões COMPRAR PELO WHATSAPP.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="cfg-origin-cep"
                        className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                      >
                        CEP de Origem da Loja
                      </label>
                      <input
                        id="cfg-origin-cep"
                        type="text"
                        maxLength={9}
                        value={formatCep(originCepInput)}
                        onChange={(e) =>
                          setOriginCepInput(e.target.value.replace(/\D/g, '').slice(0, 8))
                        }
                        placeholder="78300-154"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-sm font-bold text-[#0B1F42] tabular-nums focus:outline-none focus:bg-white focus:border-[#1A4BB8]"
                      />
                      <p className="mt-1 text-[11px] text-[#52647C]">
                        Origem utilizada no cálculo de frete para peças e produtos.
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold"
                  >
                    {saving ? 'Salvando...' : 'Salvar configurações da loja'}
                  </button>
                </form>
              )}

              {/* Tab 2: Provedor de Frete & Transportadoras */}
              {activeTab === 'frete' && (
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div>
                    <label
                      htmlFor="cfg-provider"
                      className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                    >
                      Provedor de Cálculo de Frete
                    </label>
                    <select
                      id="cfg-provider"
                      value={providerInput}
                      onChange={(e) =>
                        setProviderInput(e.target.value as ShippingProviderId)
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-sm font-bold text-[#0B1F42] focus:outline-none focus:bg-white focus:border-[#1A4BB8]"
                    >
                      <option value="none">
                        Somente consulta pelo WhatsApp (provedor não configurado)
                      </option>
                      <option value="melhor_envio">Melhor Envio (API Oficial)</option>
                      <option value="frenet">Frenet (API Oficial)</option>
                      <option value="correios">Correios (API Oficial)</option>
                      <option value="custom_carriers">
                        Transportadoras configuradas pela empresa
                      </option>
                    </select>
                  </div>

                  {/* Env Credentials Readiness (never exposes secrets) */}
                  <div className="p-4 rounded-xl bg-[#EEF4FC] border border-[#C2D3E8] space-y-2">
                    <p className="text-xs font-extrabold text-[#0B1F42]">
                      Status das credenciais no servidor (.env):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      {[
                        {
                          label: 'Melhor Envio (MELHOR_ENVIO_TOKEN)',
                          ok: status?.shippingCredentialsStatus.melhor_envio,
                        },
                        {
                          label: 'Frenet (FRENET_TOKEN)',
                          ok: status?.shippingCredentialsStatus.frenet,
                        },
                        {
                          label: 'Correios (CORREIOS_TOKEN)',
                          ok: status?.shippingCredentialsStatus.correios,
                        },
                      ].map((cred) => (
                        <div
                          key={cred.label}
                          className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${
                            cred.ok
                              ? 'bg-[#ECFDF5] border-[#86EFAC] text-[#064E3B]'
                              : 'bg-white border-[#D4E0EE] text-[#52647C]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-bold truncate">{cred.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Custom Carriers Rules */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#0B1F42]">
                        Transportadoras configuradas pela empresa
                      </p>
                      <button
                        type="button"
                        onClick={addCarrierRule}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFF4CC] hover:bg-[#FFE699] border border-[#E5AD1B] text-xs font-extrabold text-[#0B1F42]"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Adicionar transportadora</span>
                      </button>
                    </div>

                    {customCarriers.length === 0 ? (
                      <p className="text-xs text-[#52647C] p-3 rounded-xl bg-[#F4F8FD] border border-[#D4E0EE]">
                        Nenhuma transportadora própria cadastrada ainda.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {customCarriers.map((rule, idx) => (
                          <div
                            key={rule.id}
                            className="p-3.5 rounded-xl border border-[#C2D3E8] bg-[#F8FBFF] space-y-3"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <input
                                type="text"
                                value={rule.name}
                                placeholder="Nome da transportadora"
                                onChange={(e) => {
                                  const next = [...customCarriers];
                                  next[idx] = { ...rule, name: e.target.value };
                                  setCustomCarriers(next);
                                }}
                                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#C2D3E8] bg-white text-xs font-bold text-[#0B1F42]"
                              />
                              <input
                                type="text"
                                value={rule.service}
                                placeholder="Modalidade (ex.: Rodoviário)"
                                onChange={(e) => {
                                  const next = [...customCarriers];
                                  next[idx] = { ...rule, service: e.target.value };
                                  setCustomCarriers(next);
                                }}
                                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#C2D3E8] bg-white text-xs text-[#0B1F42]"
                              />
                              <input
                                type="text"
                                value={rule.ufList.join(',')}
                                placeholder="UFs (ex.: MT,GO ou *)"
                                onChange={(e) => {
                                  const next = [...customCarriers];
                                  next[idx] = {
                                    ...rule,
                                    ufList: e.target.value
                                      .split(',')
                                      .map((u) => u.trim().toUpperCase())
                                      .filter(Boolean),
                                  };
                                  setCustomCarriers(next);
                                }}
                                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#C2D3E8] bg-white text-xs text-[#0B1F42]"
                              />
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end text-[11px]">
                              <label className="block">
                                <span className="font-bold text-[#384B65]">Valor base (R$)</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={rule.basePrice}
                                  onChange={(e) => {
                                    const next = [...customCarriers];
                                    next[idx] = {
                                      ...rule,
                                      basePrice: Number(e.target.value) || 0,
                                    };
                                    setCustomCarriers(next);
                                  }}
                                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[#C2D3E8] bg-white text-xs font-bold"
                                />
                              </label>
                              <label className="block">
                                <span className="font-bold text-[#384B65]">Por kg (R$)</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={rule.pricePerKg}
                                  onChange={(e) => {
                                    const next = [...customCarriers];
                                    next[idx] = {
                                      ...rule,
                                      pricePerKg: Number(e.target.value) || 0,
                                    };
                                    setCustomCarriers(next);
                                  }}
                                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[#C2D3E8] bg-white text-xs font-bold"
                                />
                              </label>
                              <label className="block">
                                <span className="font-bold text-[#384B65]">Prazo (dias)</span>
                                <input
                                  type="number"
                                  min={1}
                                  value={rule.estimatedDays}
                                  onChange={(e) => {
                                    const next = [...customCarriers];
                                    next[idx] = {
                                      ...rule,
                                      estimatedDays: Number(e.target.value) || 1,
                                    };
                                    setCustomCarriers(next);
                                  }}
                                  className="mt-1 w-full min-h-[36px] px-2 rounded-lg border border-[#C2D3E8] bg-white text-xs font-bold"
                                />
                              </label>
                              <label className="flex items-center gap-1.5 min-h-[36px] font-bold text-[#0B1F42]">
                                <input
                                  type="checkbox"
                                  checked={rule.active}
                                  onChange={(e) => {
                                    const next = [...customCarriers];
                                    next[idx] = { ...rule, active: e.target.checked };
                                    setCustomCarriers(next);
                                  }}
                                />
                                <span>Ativa</span>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomCarriers((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="min-h-[36px] inline-flex items-center justify-center gap-1 px-2.5 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] font-bold"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Remover</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold"
                  >
                    {saving ? 'Salvando...' : 'Salvar configurações de frete'}
                  </button>
                </form>
              )}

              {/* Tab 3: Pagamentos (Pix, Cartão & Boleto) */}
              {activeTab === 'pagamentos' && (
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div>
                    <label
                      htmlFor="cfg-pay-provider"
                      className="block text-xs font-bold text-[#0B1F42] mb-1.5"
                    >
                      Gateway / Provedor de Pagamentos Online
                    </label>
                    <select
                      id="cfg-pay-provider"
                      value={paymentConfigInput.paymentProvider}
                      onChange={(e) =>
                        setPaymentConfigInput((prev) => ({
                          ...prev,
                          paymentProvider: e.target.value as PaymentProviderId,
                        }))
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-sm font-bold text-[#0B1F42] focus:outline-none focus:bg-white focus:border-[#1A4BB8]"
                    >
                      <option value="pix_direto">
                        Pix Direto (QR Code BACEN) + Cartão/Boleto assistido
                      </option>
                      <option value="mercado_pago">
                        Mercado Pago (Checkout Pro Cartão + Pix + Boleto)
                      </option>
                      <option value="asaas">
                        Asaas (Pix QR + Boleto Bancário + Cartão)
                      </option>
                    </select>
                  </div>

                  <div className="p-4 rounded-xl bg-[#EEF4FC] border border-[#C2D3E8] space-y-2">
                    <p className="text-xs font-extrabold text-[#0B1F42]">
                      Credenciais privadas configuradas no servidor (.env):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {[
                        {
                          label: 'Mercado Pago (MERCADO_PAGO_ACCESS_TOKEN)',
                          ok: status?.paymentCredentialsStatus?.mercado_pago,
                        },
                        {
                          label: 'Asaas (ASAAS_API_KEY)',
                          ok: status?.paymentCredentialsStatus?.asaas,
                        },
                      ].map((cred) => (
                        <div
                          key={cred.label}
                          className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${
                            cred.ok
                              ? 'bg-[#ECFDF5] border-[#86EFAC] text-[#064E3B]'
                              : 'bg-white border-[#D4E0EE] text-[#52647C]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-bold truncate">{cred.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-extrabold text-[#0B1F42]">
                      Formas de pagamento ativas no checkout do site
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      {(['pix', 'card', 'boleto'] as const).map((m) => (
                        <label
                          key={m}
                          className="flex items-center gap-2 p-3 rounded-xl border border-[#C2D3E8] bg-white font-bold text-[#0B1F42] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={paymentConfigInput.enabledMethods[m]}
                            onChange={(e) =>
                              setPaymentConfigInput((prev) => ({
                                ...prev,
                                enabledMethods: {
                                  ...prev.enabledMethods,
                                  [m]: e.target.checked,
                                },
                              }))
                            }
                          />
                          <span>{PAYMENT_METHOD_LABELS[m].title}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <label className="block">
                      <span className="font-bold text-[#0B1F42]">
                        Chave Pix da Empresa (CNPJ, Telefone, E-mail ou Aleatória)
                      </span>
                      <input
                        type="text"
                        value={paymentConfigInput.pixKey}
                        onChange={(e) =>
                          setPaymentConfigInput((prev) => ({
                            ...prev,
                            pixKey: e.target.value,
                          }))
                        }
                        placeholder="Ex.: 00.000.000/0001-00"
                        className="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] font-bold text-[#0B1F42]"
                      />
                    </label>
                    <label className="block">
                      <span className="font-bold text-[#0B1F42]">
                        Nome do Recebedor Pix
                      </span>
                      <input
                        type="text"
                        maxLength={25}
                        value={paymentConfigInput.pixBeneficiary}
                        onChange={(e) =>
                          setPaymentConfigInput((prev) => ({
                            ...prev,
                            pixBeneficiary: e.target.value,
                          }))
                        }
                        className="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] font-bold text-[#0B1F42]"
                      />
                    </label>
                    <label className="block">
                      <span className="font-bold text-[#0B1F42]">Cidade Pix</span>
                      <input
                        type="text"
                        maxLength={15}
                        value={paymentConfigInput.pixCity}
                        onChange={(e) =>
                          setPaymentConfigInput((prev) => ({
                            ...prev,
                            pixCity: e.target.value,
                          }))
                        }
                        className="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] font-bold text-[#0B1F42]"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="font-bold text-[#0B1F42]">
                          Desconto Pix (%)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={25}
                          step={0.5}
                          value={paymentConfigInput.pixDiscountPercent}
                          onChange={(e) =>
                            setPaymentConfigInput((prev) => ({
                              ...prev,
                              pixDiscountPercent: Number(e.target.value) || 0,
                            }))
                          }
                          className="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] font-bold text-[#0B1F42] tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="font-bold text-[#0B1F42]">
                          Máx. parcelas cartão
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={paymentConfigInput.maxInstallments}
                          onChange={(e) =>
                            setPaymentConfigInput((prev) => ({
                              ...prev,
                              maxInstallments: Math.max(
                                1,
                                Math.min(12, Math.round(Number(e.target.value) || 1))
                              ),
                            }))
                          }
                          className="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] font-bold text-[#0B1F42] tabular-nums"
                        />
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold"
                  >
                    {saving ? 'Salvando...' : 'Salvar formas de pagamento'}
                  </button>
                </form>
              )}

              {/* Tab 4: Pedidos Recebidos pelo Site */}
              {activeTab === 'pedidos' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0B1F42]">
                      Pedidos realizados pelo checkout do site ({ordersList.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => authToken && void loadOrders(authToken)}
                      disabled={ordersLoading}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF4FC] border border-[#C2D3E8] text-xs font-extrabold text-[#0B1F42]"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Atualizar</span>
                    </button>
                  </div>

                  {ordersLoading && ordersList.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Carregando pedidos...
                    </p>
                  ) : ordersList.length === 0 ? (
                    <p className="text-xs text-[#52647C] p-4 rounded-xl bg-[#F4F8FD] border border-[#D4E0EE] text-center">
                      Nenhum pedido registrado pelo site até o momento.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                      {ordersList.map((ord) => (
                        <div
                          key={ord.orderCode}
                          className="p-4 rounded-xl bg-white border border-[#C2D3E8] space-y-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-extrabold text-[#0B1F42] text-sm tabular-nums">
                                {ord.orderCode}
                              </span>{' '}
                              <span className="text-slate-500">
                                · {new Date(ord.createdAt).toLocaleString('pt-BR')}
                              </span>
                            </div>

                            <select
                              value={ord.status}
                              disabled={updatingOrderCode === ord.orderCode}
                              onChange={(e) =>
                                void handleUpdateOrderStatus(
                                  ord.orderCode,
                                  e.target.value as OrderStatusId
                                )
                              }
                              aria-label={`Alterar status do pedido ${ord.orderCode}`}
                              className="min-h-[34px] px-2.5 rounded-lg border border-[#C2D3E8] bg-[#F4F7FB] font-bold text-[#0B1F42]"
                            >
                              {(
                                Object.keys(ORDER_STATUS_META) as OrderStatusId[]
                              ).map((st) => (
                                <option key={st} value={st}>
                                  {ORDER_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="text-slate-700 space-y-0.5">
                            <p>
                              <strong>Cliente:</strong> {ord.customer.fullName} (
                              {ord.customer.documentMasked}) · {ord.customer.phone}
                            </p>
                            <p>
                              <strong>Entrega:</strong> {ord.shippingAddress.city}/
                              {ord.shippingAddress.state} (CEP{' '}
                              {formatCep(ord.shippingAddress.cep)})
                            </p>
                            <p>
                              <strong>Pagamento:</strong>{' '}
                              {PAYMENT_METHOD_LABELS[ord.payment.method].title} ·{' '}
                              <strong>Total:</strong>{' '}
                              <span className="tabular-nums font-extrabold text-[#0B1F42]">
                                {ord.pricing.total !== null
                                  ? formatBRL(ord.pricing.total)
                                  : 'A confirmar'}
                              </span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5: Preços, Códigos & Medidas Reais de Produtos */}
              {activeTab === 'produtos' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#1A4BB8] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Filtrar peça ou produto por nome..."
                        className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-[#C2D3E8] bg-[#F2F6FC] text-xs font-semibold text-[#0B1F42]"
                      />
                    </div>
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#C2D3E8] bg-white text-xs font-bold text-[#0B1F42]"
                    >
                      {filteredProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.categoryLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedProduct && (
                    <form
                      onSubmit={handleSaveProductOverride}
                      className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#C2D3E8] space-y-4"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-[#0B1F42]">
                          {selectedProduct.name}
                        </p>
                        {selectedResolvedLogistics && (
                          <p className="text-[11px] text-[#384B65] mt-0.5">
                            Dados atuais do catálogo:{' '}
                            {selectedResolvedLogistics.weightKg
                              ? `${selectedResolvedLogistics.weightKg} kg`
                              : 'peso não informado'}{' '}
                            ·{' '}
                            {selectedResolvedLogistics.dimensionsCm
                              ? `${selectedResolvedLogistics.dimensionsCm.heightCm} × ${selectedResolvedLogistics.dimensionsCm.widthCm} × ${selectedResolvedLogistics.dimensionsCm.lengthCm} cm`
                              : 'dimensões não informadas'}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        <label className="block">
                          <span className="font-bold text-[#0B1F42]">Preço anunciado (R$)</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            placeholder="Vazio = Sob consulta"
                            className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-[#C2D3E8] bg-white font-bold"
                          />
                        </label>
                        <label className="block">
                          <span className="font-bold text-[#0B1F42]">Código / SKU</span>
                          <input
                            type="text"
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value)}
                            placeholder="Ex.: 2626571"
                            className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-[#C2D3E8] bg-white font-bold"
                          />
                        </label>
                        <label className="block">
                          <span className="font-bold text-[#0B1F42]">Peso real (kg)</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editWeight}
                            onChange={(e) => setEditWeight(e.target.value)}
                            placeholder="kg"
                            className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-[#C2D3E8] bg-white font-bold"
                          />
                        </label>
                        <label className="block">
                          <span className="font-bold text-[#0B1F42]">Altura (cm)</span>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={editHeight}
                            onChange={(e) => setEditHeight(e.target.value)}
                            placeholder="cm"
                            className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-[#C2D3E8] bg-white font-bold"
                          />
                        </label>
                        <label className="block">
                          <span className="font-bold text-[#0B1F42]">Largura (cm)</span>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={editWidth}
                            onChange={(e) => setEditWidth(e.target.value)}
                            placeholder="cm"
                            className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-[#C2D3E8] bg-white font-bold"
                          />
                        </label>
                        <label className="block">
                          <span className="font-bold text-[#0B1F42]">Comprimento (cm)</span>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={editLength}
                            onChange={(e) => setEditLength(e.target.value)}
                            placeholder="cm"
                            className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-[#C2D3E8] bg-white font-bold"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1A4BB8] hover:bg-[#12378C] disabled:opacity-60 text-white text-xs font-extrabold"
                      >
                        {saving ? 'Salvando...' : 'Salvar dados do produto'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
