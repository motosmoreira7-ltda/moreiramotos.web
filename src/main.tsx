import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StoreProvider } from "./store";
import { AuthProvider } from "./auth";
import { Notice } from "./ui";
import {
  PublicLayout,
  Home,
  Catalog,
  Detail,
  Financing,
  Trade,
  About,
  Privacy,
} from "./Public";
const Access = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Access })),
);
const AdminLayout = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.AdminLayout })),
);
const Dashboard = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Dashboard })),
);
const Stock = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Stock })),
);
const Deals = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Deals })),
);
const Sales = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Sales })),
);
const Purchases = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Purchases })),
);
const Promotions = React.lazy(() =>
  import("./Admin").then((m) => ({ default: m.Promotions })),
);
const Reports = React.lazy(() =>
  import("./Management").then((m) => ({ default: m.Reports })),
);
const Team = React.lazy(() =>
  import("./Management").then((m) => ({ default: m.Team })),
);
const Configuration = React.lazy(() =>
  import("./Management").then((m) => ({ default: m.Configuration })),
);
const AuditLog = React.lazy(() =>
  import("./Management").then((m) => ({ default: m.AuditLog })),
);
const InternalSimulator = React.lazy(() =>
  import("./Simulation").then((m) => ({ default: m.InternalSimulator })),
);
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./styles.css";
import "./refinement.css";
function ScrollReset() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
const queryClient = new QueryClient();
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
        <StoreProvider>
          <a className="skip-link" href="#conteudo">
            Pular para conteúdo
          </a>
          <ScrollReset />
          <React.Suspense
            fallback={
              <div className="empty" role="status">
                Carregando…
              </div>
            }
          >
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<Home />} />
                <Route path="motos" element={<Catalog />} />
                <Route path="motos/:slug" element={<Detail />} />
                <Route path="financiamento" element={<Financing />} />
                <Route path="troca" element={<Trade />} />
                <Route path="sobre" element={<About />} />
                <Route path="privacidade" element={<Privacy />} />
              </Route>
              <Route path="acesso" element={<Access />} />
              <Route path="painel" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="simulador" element={<InternalSimulator />} />
                <Route path="estoque" element={<Stock />} />
                <Route path="negociacoes" element={<Deals />} />
                <Route path="vendas" element={<Sales />} />
                <Route path="compras" element={<Purchases />} />
                <Route path="promocoes" element={<Promotions />} />
                <Route path="relatorios" element={<Reports />} />
                <Route path="equipe" element={<Team />} />
                <Route path="configuracoes" element={<Configuration />} />
                <Route path="historico" element={<AuditLog />} />
              </Route>
              <Route
                path="*"
                element={
                  <div className="empty">
                    <h1>Página não encontrada</h1>
                    <Link to="/">Voltar ao início</Link>
                  </div>
                }
              />
            </Routes>
          </React.Suspense>
          <Notice />
        </StoreProvider>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
