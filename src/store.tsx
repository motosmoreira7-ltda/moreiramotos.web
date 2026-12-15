import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialState } from "./demo";
import { uid, type State } from "./domain";
import { useAuth } from "./auth";
import { loadPaymentSettings } from "./supabase-data";
interface Context {
  state: State;
  change: (action: string, fn: (s: State) => State) => void;
  reset: () => void;
  role: "owner" | "seller";
  notice: string;
  notify: (s: string) => void;
}
const Store = createContext<Context>(null!);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const { role: authRole } = useAuth();
  const { isAuthenticated } = useAuth();
  const [notice, notify] = useState("");
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    void loadPaymentSettings()
      .then((payment) => active && setState((current) => ({ ...current, settings: { ...current.settings, payment } })))
      .catch(() => undefined);
    return () => { active = false; };
  }, [isAuthenticated]);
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
          setState(initialState());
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
