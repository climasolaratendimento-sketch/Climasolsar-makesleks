import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { COMPANY_INFO } from '../data/catalog';
import {
  buildWhatsAppDirectUrl,
  formatCep,
  type ProductOverride,
} from '../utils/productLogistics';
import {
  buildDefaultAirflowModels,
  DEFAULT_AIRFLOW_PARAMETERS,
  sanitizeAirflowModels,
  sanitizeAirflowParameters,
  type AirflowModelEntry,
  type AirflowTechnicalParameters,
} from '../utils/airflowCalculator';
import {
  DEFAULT_PAYMENT_CONFIG,
  type PaymentConfigPublic,
} from '../utils/paymentUtils';

export type ShippingProviderId =
  | 'none'
  | 'melhor_envio'
  | 'frenet'
  | 'correios'
  | 'custom_carriers';

export interface StoreConfigState {
  whatsappNumber: string;
  whatsappDisplay: string;
  originCep: string;
  originCepFormatted: string;
  shippingProvider: ShippingProviderId;
  providerConfigured: boolean;
  productOverrides: Record<string, ProductOverride>;
  airflowModels: AirflowModelEntry[];
  airflowParameters: AirflowTechnicalParameters;
  paymentConfig: PaymentConfigPublic;
  paymentGatewayConfigured: boolean;
  pixConfigured: boolean;
  aiChatAvailable: boolean;
  isLoaded: boolean;
  refreshConfig: () => Promise<void>;
  buildConfiguredWhatsAppUrl: (message: string) => string;
  defaultWhatsappUrl: string;
}

const DEFAULT_WHATSAPP = COMPANY_INFO.whatsappNumber;
const DEFAULT_DISPLAY = COMPANY_INFO.phoneDisplay;
const DEFAULT_ORIGIN_CEP = COMPANY_INFO.address.cep.replace(/\D/g, '');
const DEFAULT_MESSAGE =
  'Olá! Vim pelo site da Clima Solar Climatizadores e gostaria de consultar peças ou solicitar um atendimento.';
const DEFAULT_AIRFLOW_MODELS = buildDefaultAirflowModels();

const StoreConfigContext = createContext<StoreConfigState>({
  whatsappNumber: DEFAULT_WHATSAPP,
  whatsappDisplay: DEFAULT_DISPLAY,
  originCep: DEFAULT_ORIGIN_CEP,
  originCepFormatted: formatCep(DEFAULT_ORIGIN_CEP),
  shippingProvider: 'none',
  providerConfigured: false,
  productOverrides: {},
  airflowModels: DEFAULT_AIRFLOW_MODELS,
  airflowParameters: DEFAULT_AIRFLOW_PARAMETERS,
  paymentConfig: DEFAULT_PAYMENT_CONFIG,
  paymentGatewayConfigured: false,
  pixConfigured: false,
  aiChatAvailable: false,
  isLoaded: false,
  refreshConfig: async () => {},
  buildConfiguredWhatsAppUrl: (message: string) =>
    buildWhatsAppDirectUrl(message, DEFAULT_WHATSAPP),
  defaultWhatsappUrl: buildWhatsAppDirectUrl(DEFAULT_MESSAGE, DEFAULT_WHATSAPP),
});

interface ApiStoreConfigResponse {
  whatsappNumber?: string;
  whatsappDisplay?: string;
  originCep?: string;
  shippingProvider?: ShippingProviderId;
  providerConfigured?: boolean;
  productOverrides?: Record<string, ProductOverride>;
  airflowModels?: unknown;
  airflowParameters?: Partial<AirflowTechnicalParameters>;
  paymentConfig?: PaymentConfigPublic;
  paymentGatewayConfigured?: boolean;
  pixConfigured?: boolean;
  aiChatAvailable?: boolean;
}

export function StoreConfigProvider({ children }: { children: ReactNode }) {
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP);
  const [whatsappDisplay, setWhatsappDisplay] = useState(DEFAULT_DISPLAY);
  const [originCep, setOriginCep] = useState(DEFAULT_ORIGIN_CEP);
  const [shippingProvider, setShippingProvider] =
    useState<ShippingProviderId>('none');
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [productOverrides, setProductOverrides] = useState<
    Record<string, ProductOverride>
  >({});
  const [airflowModels, setAirflowModels] = useState<AirflowModelEntry[]>(
    DEFAULT_AIRFLOW_MODELS
  );
  const [airflowParameters, setAirflowParameters] =
    useState<AirflowTechnicalParameters>(DEFAULT_AIRFLOW_PARAMETERS);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigPublic>(
    DEFAULT_PAYMENT_CONFIG
  );
  const [paymentGatewayConfigured, setPaymentGatewayConfigured] =
    useState(false);
  const [pixConfigured, setPixConfigured] = useState(false);
  const [aiChatAvailable, setAiChatAvailable] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/store-config', {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as ApiStoreConfigResponse;
      if (data.whatsappNumber) setWhatsappNumber(data.whatsappNumber);
      if (data.whatsappDisplay) setWhatsappDisplay(data.whatsappDisplay);
      if (data.originCep) setOriginCep(data.originCep);
      if (data.shippingProvider) setShippingProvider(data.shippingProvider);
      if (typeof data.providerConfigured === 'boolean') {
        setProviderConfigured(data.providerConfigured);
      }
      if (data.productOverrides && typeof data.productOverrides === 'object') {
        setProductOverrides(data.productOverrides);
      }
      if (data.airflowModels !== undefined) {
        const cleanedModels = sanitizeAirflowModels(data.airflowModels);
        if (cleanedModels) setAirflowModels(cleanedModels);
      }
      if (data.airflowParameters) {
        setAirflowParameters(sanitizeAirflowParameters(data.airflowParameters));
      }
      if (data.paymentConfig && typeof data.paymentConfig === 'object') {
        setPaymentConfig(data.paymentConfig);
      }
      if (typeof data.paymentGatewayConfigured === 'boolean') {
        setPaymentGatewayConfigured(data.paymentGatewayConfigured);
      }
      if (typeof data.pixConfigured === 'boolean') {
        setPixConfigured(data.pixConfigured);
      }
      if (typeof data.aiChatAvailable === 'boolean') {
        setAiChatAvailable(data.aiChatAvailable);
      }
    } catch {
      // Keeps safe COMPANY_INFO defaults when backend is unavailable
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  const buildConfiguredWhatsAppUrl = useCallback(
    (message: string) => buildWhatsAppDirectUrl(message, whatsappNumber),
    [whatsappNumber]
  );

  const value = useMemo<StoreConfigState>(
    () => ({
      whatsappNumber,
      whatsappDisplay,
      originCep,
      originCepFormatted: formatCep(originCep),
      shippingProvider,
      providerConfigured,
      productOverrides,
      airflowModels,
      airflowParameters,
      paymentConfig,
      paymentGatewayConfigured,
      pixConfigured,
      aiChatAvailable,
      isLoaded,
      refreshConfig,
      buildConfiguredWhatsAppUrl,
      defaultWhatsappUrl: buildWhatsAppDirectUrl(
        DEFAULT_MESSAGE,
        whatsappNumber
      ),
    }),
    [
      whatsappNumber,
      whatsappDisplay,
      originCep,
      shippingProvider,
      providerConfigured,
      productOverrides,
      airflowModels,
      airflowParameters,
      paymentConfig,
      paymentGatewayConfigured,
      pixConfigured,
      aiChatAvailable,
      isLoaded,
      refreshConfig,
      buildConfiguredWhatsAppUrl,
    ]
  );

  return (
    <StoreConfigContext.Provider value={value}>
      {children}
    </StoreConfigContext.Provider>
  );
}

export function useStoreConfig(): StoreConfigState {
  return useContext(StoreConfigContext);
}
