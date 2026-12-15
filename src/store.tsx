import { createContext, useContext, useState, type ReactNode } from "react";
import { initialState } from "./demo";
import { uid, type State } from "./domain";
interface Context {
  state: State;
  change: (action: string, fn: (s: State) => State) => void;
  reset: () => void;
  role: "owner" | "seller";
  setRole: (r: "owner" | "seller") => void;
  notice: string;
  notify: (s: string) => void;
}
const Store = createContext<Context>(null!);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const [role, setRole] = useState<"owner" | "seller">("owner");
  const [notice, notify] = useState("");
  function change(action: string, fn: (s: State) => State) {
    const next = fn(state);
    setState({
      ...next,
      audit: [
        {
          id: uid(),
          date: new Date().toISOString(),
          actor: role === "owner" ? "Gestor exemplo" : "Vendedor exemplo",
          action,
        },
        ...next.audit,
      ],
    });
    notify(`${action}. Alteração apenas nesta sessão de demonstração.`);
  }
  return (
    <Store.Provider
      value={{
        state,
        change,
        reset: () => {
          setState(initialState());
          notify("Demonstração reiniciada.");
        },
        role,
        setRole,
        notice,
        notify,
      }}
    >
      {children}
    </Store.Provider>
  );
}
// Este adaptador em memória é exclusivo da revisão. A implementação SQL só será criada após aprovação.
// A interface nunca deve usar este contexto como autorização de produção.
export const useStore = () => useContext(Store);
