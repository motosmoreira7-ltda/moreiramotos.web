import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { uid, type State } from "./domain";
import { useAuth } from "./auth";
import { loadPaymentSettings, loadPublicData } from "./supabase-data";
interface Context {
  state: State;
  change: (action: string, fn: (s: State) => State) => void;
  reset: () => void;
  role: "owner" | "seller";
  notice: string;
  notify: (s: string) => void;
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
  const { role: authRole } = useAuth();
  const { isAuthenticated } = useAuth();
  const [notice, notify] = useState("");
  const { pathname } = useLocation();
  useEffect(() => {
    let active = true;
    if (pathname === "/acesso") return () => { active = false; };
    void loadPublicData()
      .then(({ bikes, settings }) => active && setState((current) => ({ ...current, bikes, settings: { ...current.settings, ...settings } })))
      .catch(() => undefined);
    if (isAuthenticated) void loadPaymentSettings().then((payment) => active && setState((current) => ({ ...current, settings: { ...current.settings, payment } }))).catch(() => undefined);
    return () => { active = false; };
  }, [isAuthenticated, pathname]);
  function change(action: string, fn: (s: State) => State) {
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
    notify(`${action}. Alteração salva nesta sessão.`);
  }
  return (
    <Store.Provider
      value={{
        state,
        change,
        reset: () => {
          setState(emptyOperationalState());
          notify("Alterações locais reiniciadas.");
        },
        role: authRole ?? "seller",
        notice,
        notify,
      }}
    >
      {children}
    </Store.Provider>
  );
}
// Este adaptador ainda mantém domínios não migrados em memória. A autorização vem do Supabase Auth/profile.
export const useStore = () => useContext(Store);
