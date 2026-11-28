import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { CATALOG_ITEMS, type CatalogItem } from '../data/catalog';
import type { OrderStatusId, PaymentMethodId, PaymentProviderId } from '../utils/paymentUtils';

export interface CartEntry {
  productId: string;
  quantity: number;
}

export interface OrderReceipt {
  orderCode: string;
  accessToken?: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatusId;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    documentMasked: string;
  };
  shippingAddress: {
    cep: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  items: Array<{
    productId: string;
    name: string;
    model?: string;
    code: string | null;
    quantity: number;
    unitPrice: number | null;
    lineTotal: number | null;
  }>;
  pricing: {
    hasAllPrices: boolean;
    subtotal: number | null;
    pixDiscount: number;
    shippingPrice: number | null;
    shippingCarrier: string | null;
    total: number | null;
  };
  payment: {
    method: PaymentMethodId;
    provider: PaymentProviderId;
    installments: number;
    pixCopyPaste?: string | null;
    pixQrBase64?: string | null;
    boletoUrl?: string | null;
    boletoBarcode?: string | null;
    checkoutUrl?: string | null;
    gatewayReference?: string | null;
    gatewayNotice?: string | null;
  };
  notes: string;
}

interface CartContextValue {
  items: CartEntry[];
  totalQuantity: number;
  isCartOpen: boolean;
  isCheckoutOpen: boolean;
  isOrderTrackerOpen: boolean;
  lastOrder: OrderReceipt | null;
  preselectedShippingId: string | null;
  preselectedCep: string;
  openCart: () => void;
  closeCart: () => void;
  openCheckout: (opts?: { shippingId?: string | null; cep?: string }) => void;
  closeCheckout: () => void;
  openOrderTracker: () => void;
  closeOrderTracker: () => void;
  addItem: (
    item: CatalogItem,
    quantity?: number,
    options?: { openCartDrawer?: boolean; openCheckoutNow?: boolean; shippingId?: string | null; cep?: string }
  ) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  setLastOrder: (order: OrderReceipt | null) => void;
}

const CART_STORAGE_KEY = 'clima_solar_cart_v1';
const VALID_PRODUCT_IDS = new Set(CATALOG_ITEMS.map((p) => p.id));

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (e): e is CartEntry =>
            Boolean(e) &&
            typeof e.productId === 'string' &&
            VALID_PRODUCT_IDS.has(e.productId) &&
            Number.isFinite(Number(e.quantity)) &&
            Number(e.quantity) >= 1
        )
        .map((e) => ({
          productId: e.productId,
          quantity: Math.min(99, Math.max(1, Math.round(Number(e.quantity)))),
        }));
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrderTrackerOpen, setIsOrderTrackerOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderReceipt | null>(null);
  const [preselectedShippingId, setPreselectedShippingId] = useState<string | null>(null);
  const [preselectedCep, setPreselectedCep] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const totalQuantity = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items]
  );

  const addItem = useCallback(
    (
      item: CatalogItem,
      quantity = 1,
      options?: {
        openCartDrawer?: boolean;
        openCheckoutNow?: boolean;
        shippingId?: string | null;
        cep?: string;
      }
    ) => {
      const safeQty = Math.max(1, Math.min(99, Math.round(quantity)));
      setItems((prev) => {
        const idx = prev.findIndex((e) => e.productId === item.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(99, updated[idx].quantity + safeQty),
          };
          return updated;
        }
        return [...prev, { productId: item.id, quantity: safeQty }];
      });

      if (options?.shippingId !== undefined) {
        setPreselectedShippingId(options.shippingId ?? null);
      }
      if (options?.cep) {
        setPreselectedCep(options.cep);
      }

      if (options?.openCheckoutNow) {
        setIsCartOpen(false);
        setIsCheckoutOpen(true);
      } else if (options?.openCartDrawer) {
        setIsCartOpen(true);
      }
    },
    []
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const safeQty = Math.round(quantity);
    if (safeQty <= 0) {
      setItems((prev) => prev.filter((e) => e.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((e) =>
        e.productId === productId
          ? { ...e, quantity: Math.min(99, safeQty) }
          : e
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((e) => e.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const openCheckout = useCallback(
    (opts?: { shippingId?: string | null; cep?: string }) => {
      if (opts?.shippingId !== undefined) {
        setPreselectedShippingId(opts.shippingId ?? null);
      }
      if (opts?.cep) {
        setPreselectedCep(opts.cep);
      }
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    },
    []
  );

  const closeCheckout = useCallback(() => setIsCheckoutOpen(false), []);
  const openOrderTracker = useCallback(() => setIsOrderTrackerOpen(true), []);
  const closeOrderTracker = useCallback(() => setIsOrderTrackerOpen(false), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalQuantity,
      isCartOpen,
      isCheckoutOpen,
      isOrderTrackerOpen,
      lastOrder,
      preselectedShippingId,
      preselectedCep,
      openCart,
      closeCart,
      openCheckout,
      closeCheckout,
      openOrderTracker,
      closeOrderTracker,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      setLastOrder,
    }),
    [
      items,
      totalQuantity,
      isCartOpen,
      isCheckoutOpen,
      isOrderTrackerOpen,
      lastOrder,
      preselectedShippingId,
      preselectedCep,
      openCart,
      closeCart,
      openCheckout,
      closeCheckout,
      openOrderTracker,
      closeOrderTracker,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart deve ser usado dentro de CartProvider.');
  }
  return ctx;
}
