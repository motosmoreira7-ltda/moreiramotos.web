/* eslint-disable react-hooks/set-state-in-effect */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { uid, type State } from "./domain";
import { useAuth } from "./auth";
import { loadCompanySettings, loadInventory, loadPaymentSettings, loadPublicData, loadPublicSettings } from "./supabase-data";
import { isAdminRoute, isPublicRoute } from "./public-bootstrap";
interface Context {
  state: State;
  publicBikes: State["bikes"];
  change: (action: string, fn: (s: State) => State, notifyUser?: boolean) => void;
  reset: () => void;
  role: "owner" | "seller";
  notice: string;
  notify: (s: string) => void;
  publicStatus: "not-loaded" | "loading" | "loaded" | "error";
  inventoryStatus: "not-loaded" | "loading" | "loaded" | "error";
  settingsStatus: "not-loaded" | "loading" | "loaded" | "error";
  refreshPublic: () => Promise<void>;
}
const Store = createContext<Context>(null!);
function emptyOperationalState(): State {
  return {
    bikes: [], deals: [], sales: [], promotions: [], members: [], audit: [], acquisitions: [], simulations: [],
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
  const { role: authRole } = useAuth();
  const { isAuthenticated } = useAuth();
  const [notice, notify] = useState("");
  const [publicStatus, setPublicStatus] = useState<Context["publicStatus"]>("not-loaded");
  const [inventoryStatus, setInventoryStatus] = useState<Context["inventoryStatus"]>("not-loaded");
  const [settingsStatus, setSettingsStatus] = useState<Context["settingsStatus"]>("not-loaded");
  const publicRequest = useRef(0);
  const adminRequest = useRef(0);
  const publicSettingsRequest = useRef(0);
  const adminSettingsRequest = useRef(0);
  const { pathname } = useLocation();
  const publicRoute = isPublicRoute(pathname);
  const publicSettingsRoute = publicRoute || pathname === "/acesso";
  const adminRoute = isAdminRoute(pathname);
  const refreshPublic = useCallback(async () => {
    const requestId = ++publicRequest.current;
    setPublicStatus("loading");
    try {
      const bikes = await loadPublicData();
      if (requestId !== publicRequest.current) return;
      setPublicBikes(bikes);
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
      const bikes = await loadInventory();
      if (requestId !== adminRequest.current) return;
      setState((current) => ({ ...current, bikes }));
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
    if (publicRoute) void refreshPublic();
    setSettingsStatus("loading");
    void loadPublicSettings()
      .then((settings) => {
        if (!active || settingsRequestId !== publicSettingsRequest.current) return;
        setState((current) => ({ ...current, settings: { ...current.settings, ...settings } }));
        setSettingsStatus("loaded");
      })
      .catch(() => active && settingsRequestId === publicSettingsRequest.current && setSettingsStatus("error"));
    if (isAuthenticated && publicRoute) void loadPaymentSettings().then((payment) => active && setState((current) => ({ ...current, settings: { ...current.settings, payment } }))).catch(() => undefined);
    return () => { active = false; };
  }, [isAuthenticated, publicRoute, publicSettingsRoute, refreshPublic]);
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
        refreshPublic,
      }}
    >
      {children}
    </Store.Provider>
  );
}
// Este adaptador ainda mantém domínios não migrados em memória. A autorização vem do Supabase Auth/profile.
export const useStore = () => useContext(Store);
