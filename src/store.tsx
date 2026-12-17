/* eslint-disable react-hooks/set-state-in-effect */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { uid, type State } from "./domain";
import { useAuth } from "./auth";
import { loadCompanySettings, loadInventory, loadPaymentSettings, loadPublicData, loadPublicSettings, loadSales, loadSalesProfiles, type PublicCatalogQuery } from "./supabase-data";
import { isAdminRoute, isPublicRoute } from "./public-bootstrap";
interface Context {
  state: State;
  publicBikes: State["bikes"];
  publicOfferBikes: State["bikes"];
  publicTotal: number;
  change: (action: string, fn: (s: State) => State, notifyUser?: boolean) => void;
  reset: () => void;
  role: "owner" | "seller";
  notice: string;
  notify: (s: string) => void;
  publicStatus: "not-loaded" | "loading" | "loaded" | "error";
  inventoryStatus: "not-loaded" | "loading" | "loaded" | "error";
  settingsStatus: "not-loaded" | "loading" | "loaded" | "error";
  paymentSettingsStatus: "not-loaded" | "loading" | "loaded" | "error";
  refreshPaymentSettings: () => Promise<void>;
  refreshAdminInventory: () => Promise<void>;
  refreshPublic: (query?: PublicCatalogQuery) => Promise<void>;
}
const Store = createContext<Context>(null!);
function emptyOperationalState(): State {
  return {
    bikes: [], deals: [], sales: [], members: [], audit: [], acquisitions: [], simulations: [],
    settings: {
      name: "Moreira Motos", whatsapp: "", instagram: "", address: "", hours: "", about: "", logo: "", lowStock: 0,
      payment: {
        pix: { enabled: false, discountCents: 0 }, cash: { enabled: false, discountCents: 0 },
        card: { enabled: false, minEntryCents: 0, rules: [] }, financing: { enabled: false, minEntryCents: 0, terms: [] },
      },
    },
  };
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(emptyOperationalState);
  const [publicBikes, setPublicBikes] = useState<State["bikes"]>([]);
  const [publicOfferBikes, setPublicOfferBikes] = useState<State["bikes"]>([]);
  const [publicTotal, setPublicTotal] = useState(0);
  const { role: authRole } = useAuth();
  const { isAuthenticated } = useAuth();
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeToken = useRef(0);
  const notify = useCallback((message: string) => {
    noticeToken.current += 1;
    const token = noticeToken.current;
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(message);
    if (message) noticeTimer.current = setTimeout(() => { if (token === noticeToken.current) setNotice(""); }, 3000);
  }, []);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
  const [publicStatus, setPublicStatus] = useState<Context["publicStatus"]>("not-loaded");
  const [inventoryStatus, setInventoryStatus] = useState<Context["inventoryStatus"]>("not-loaded");
  const [settingsStatus, setSettingsStatus] = useState<Context["settingsStatus"]>("not-loaded");
  const [paymentSettingsStatus, setPaymentSettingsStatus] = useState<Context["paymentSettingsStatus"]>("not-loaded");
  const publicRequest = useRef(0);
  const adminRequest = useRef(0);
  const publicSettingsRequest = useRef(0);
  const adminSettingsRequest = useRef(0);
  const paymentSettingsRequest = useRef(0);
  const { pathname, search } = useLocation();
  const publicRoute = isPublicRoute(pathname);
  const publicSettingsRoute = publicRoute || pathname === "/acesso";
  const adminRoute = isAdminRoute(pathname);
  const refreshPaymentSettings = useCallback(async () => {
    const requestId = ++paymentSettingsRequest.current;
    setPaymentSettingsStatus((current) => current === "loaded" ? current : "loading");
    try {
      const payment = await loadPaymentSettings();
      if (requestId !== paymentSettingsRequest.current) return;
      setState((current) => ({ ...current, settings: { ...current.settings, payment } }));
      setPaymentSettingsStatus("loaded");
    } catch (error) {
      if (requestId !== paymentSettingsRequest.current) return;
      setPaymentSettingsStatus("error");
      if (import.meta.env.DEV) console.error("Falha ao carregar condições de pagamento", error);
    }
  }, []);
  const refreshPublic = useCallback(async (query: PublicCatalogQuery = {}) => {
    const requestId = ++publicRequest.current;
    setPublicStatus("loading");
    try {
      const result = await loadPublicData(query);
      if (requestId !== publicRequest.current) return;
      setPublicBikes(result.bikes);
      setPublicTotal(result.total);
      setPublicStatus("loaded");
    } catch (error) {
      if (requestId !== publicRequest.current) return;
      setPublicStatus("error");
      if (import.meta.env.DEV) console.error("Falha ao carregar catálogo público", error);
    }
  }, []);
  const refreshAdminInventory = useCallback(async () => {
    const requestId = ++adminRequest.current;
    setInventoryStatus("loading");
    try {
      const [bikes, sales, members] = await Promise.all([loadInventory(), loadSales(), loadSalesProfiles()]);
      if (requestId !== adminRequest.current) return;
      setState((current) => ({ ...current, bikes, sales, members }));
      setInventoryStatus("loaded");
    } catch (error) {
      setInventoryStatus("error");
      if (import.meta.env.DEV) console.error("Falha ao carregar estoque para o dashboard", error);
    }
  }, []);
  useEffect(() => {
    let active = true;
    if (!publicSettingsRoute) return () => { active = false; };
    const settingsRequestId = ++publicSettingsRequest.current;
    if (publicRoute) {
      const params = new URLSearchParams(search);
      void refreshPublic(publicRoute && pathname === "/motos" ? {
        page: Number(params.get("page") || 1), pageSize: 12, search: params.get("busca") || undefined,
        brand: params.get("marca") || undefined, condition: params.get("condicao") || undefined,
        minPrice: params.has("min") ? Number(params.get("min")) : undefined,
        maxPrice: params.has("max") ? Number(params.get("max")) : undefined,
        minYear: params.has("ano") ? Number(params.get("ano")) : undefined,
        maxKm: params.has("km") ? Number(params.get("km")) : undefined,
        offersOnly: params.get("ofertas") === "1", order: params.get("ordem") === "menor" ? "lowest" : params.get("ordem") === "maior" ? "highest" : params.get("ordem") === "ano" ? "year" : "recent",
      } : { limit: 3, pageSize: 3, featuredFirst: true });
      if (pathname === "/") void loadPublicData({ limit: 3, pageSize: 3, offersOnly: true })
        .then((result) => active && setPublicOfferBikes(result.bikes))
        .catch(() => active && setPublicOfferBikes([]));
    }
    setSettingsStatus("loading");
    void loadPublicSettings()
      .then((settings) => {
        if (!active || settingsRequestId !== publicSettingsRequest.current) return;
        setState((current) => ({ ...current, settings: { ...current.settings, ...settings } }));
        setSettingsStatus("loaded");
      })
      .catch(() => active && settingsRequestId === publicSettingsRequest.current && setSettingsStatus("error"));
    return () => { active = false; };
  }, [adminRoute, isAuthenticated, pathname, publicRoute, publicSettingsRoute, refreshPaymentSettings, refreshPublic, search]);
  useEffect(() => {
    if (isAuthenticated && (publicRoute || adminRoute)) void refreshPaymentSettings();
  }, [adminRoute, isAuthenticated, publicRoute, refreshPaymentSettings]);
  useEffect(() => {
    if (isAuthenticated && adminRoute) void refreshAdminInventory();
  }, [adminRoute, isAuthenticated, refreshAdminInventory]);
  useEffect(() => {
    if (!isAuthenticated || !adminRoute) return;
    const settingsRequestId = ++adminSettingsRequest.current;
    let active = true;
    setSettingsStatus("loading");
    void loadCompanySettings()
      .then((settings) => {
        if (!active || settingsRequestId !== adminSettingsRequest.current) return;
        setState((current) => ({ ...current, settings: { ...current.settings, ...settings } }));
        setSettingsStatus("loaded");
      })
      .catch(() => active && settingsRequestId === adminSettingsRequest.current && setSettingsStatus("error"));
    return () => { active = false; };
  }, [adminRoute, isAuthenticated]);
  function change(action: string, fn: (s: State) => State, notifyUser = true) {
    const next = fn(state);
    setState({
      ...next,
      audit: [
        {
          id: uid(),
          date: new Date().toISOString(),
          actor: authRole === "owner" ? "Gestor" : "Vendedor",
          action,
        },
        ...next.audit,
      ],
    });
    if (notifyUser) notify(`${action}. Alteração salva nesta sessão.`);
  }
  return (
    <Store.Provider
      value={{
        state,
        publicBikes,
        publicOfferBikes,
        publicTotal,
        change,
        reset: () => {
          setState(emptyOperationalState());
          notify("Alterações locais reiniciadas.");
        },
        role: authRole ?? "seller",
        notice,
        notify,
        publicStatus,
        inventoryStatus,
        settingsStatus,
        paymentSettingsStatus,
        refreshPaymentSettings,
        refreshAdminInventory,
        refreshPublic,
      }}
    >
      {children}
    </Store.Provider>
  );
}
// Este adaptador ainda mantém domínios não migrados em memória. A autorização vem do Supabase Auth/profile.
export const useStore = () => useContext(Store);
