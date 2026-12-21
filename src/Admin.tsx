import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Bike,
  Receipt,
  ChartNoAxesCombined,
  Settings,
  ArrowUpRight,
  Plus,
  Search,
  ChevronLeft,
  Menu,
  X,
  History,
  LogOut,
  Calculator,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useStore } from "./store";
import { useAuth } from "./auth";
import { confirmPersistedSale, createMotorcycle, loadInventory, loadSalesProfiles, optimizeExistingMotorcycleImages, persistSale, saleCents, removeMotorcycleImages, reversePersistedSale, updateMotorcycle, uploadMotorcycleImages } from "./supabase-data";
import { MotorcycleSearchSelect } from "./MotorcycleSearchSelect";
import { Badge, Brand, Empty, PageTitle } from "./ui";
import { emptyBike } from "./demo";
import {
  bikeSchema,
  day,
  money,
  metrics,
  grossProfitMetrics,
  uid,
  today,
  type Bike as BikeType,
  type Sale,
  type Status,
} from "./domain";
export const stages = [
  "Aberta",
  "Em atendimento",
  "Proposta apresentada",
  "Aguardando aprovação",
  "Concluída",
  "Cancelada",
];
export const methods = [
  "Pix",
  "Dinheiro",
  "Cartão de crédito",
  "Financiamento",
  "Pagamento misto",
];
export const navigation = [
  ["", "Visão geral", LayoutDashboard],
  ["simulador", "Simulador comercial", Calculator],
  ["estoque", "Estoque", Bike],
  ["vendas", "Vendas e trocas", Receipt],
  ["relatorios", "Relatórios", ChartNoAxesCombined],
  ["configuracoes", "Configurações", Settings],
  ["historico", "Histórico", History],
] as const;
export function Access() {
  const { signIn, isAuthenticated, loading, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const result = await signIn(email, password);
    if (!result.ok) setMessage(result.message ?? "Não foi possível entrar.");
  }
  if (isAuthenticated) {
    return <Navigate to="/painel" replace />;
  }
  return (
    <section className="access-page">
      <Brand />
      <div className="access-card">
        <h1>Área comercial</h1>
        <p>Entre com seu acesso comercial.</p>
        <form onSubmit={submit}>
          <label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          <label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
          <button className="button full" disabled={loading}>{loading ? "Verificando…" : "Entrar"}</button>
        </form>
        {(message || error) && <p className="simulation-error" role="alert">{message || error}</p>}
      </div>
      <Link to="/" className="text-link">
        <ChevronLeft size={16} /> Voltar ao catálogo
      </Link>
    </section>
  );
}
export function AdminLayout() {
  const { role, loading, isAuthenticated, profile, signOut } = useAuth();
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const displayName = profile?.display_name && !profile.display_name.includes("@")
    ? profile.display_name
    : role === "owner" ? state.settings.name : "Vendedor";
  if (loading) return <div className="empty" role="status">Carregando sessão…</div>;
  if (!isAuthenticated || !role) {
    return <Navigate to="/acesso" replace />;
  }
  return (
    <div className="admin-shell">
      <aside className={open ? "sidebar is-open" : "sidebar"}>
        <Brand />
        <p className="sidebar-caption">PAINEL COMERCIAL</p>
        <nav>
          {navigation
            .filter(
              ([path]) =>
                role === "owner" ||
                !["compras", "relatorios", "configuracoes", "historico"].includes(path),
            )
            .map(([path, label, Icon]) => (
              <NavLink
                end
                to={`/painel${path ? "/" + path : ""}`}
                key={path}
                onClick={() => setOpen(false)}
              >
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
        </nav>
        <Link to="/" className="sidebar-footer">
          <ArrowUpRight size={18} /> Ver catálogo
        </Link>
      </aside>
      <div className="admin-main">
        <header className="admin-header">
          <button
            className="menu-toggle"
            aria-label="Alternar menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <span>
            {state.settings.name} <span className="muted">/ Gestão comercial</span>
          </span>
          <div className="user-menu">
            <span className="avatar">{role === "owner" ? "GM" : "VE"}</span>
            <span className="user-email caption" title={displayName}>{displayName}</span>
            <span className="user-role">{role === "owner" ? "Admin" : "Vendedor"}</span>
            <button className="logout-button" type="button" onClick={() => void signOut().then(() => navigate("/acesso"))}>
              <LogOut size={17} aria-hidden="true" /> Sair
            </button>
          </div>
        </header>
        <div className="admin-content" id="conteudo">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
export function OwnerOnly({ children }: { children: ReactNode }) {
  const { isOwner } = useAuth();
  return isOwner ? (
    children
  ) : (
    <Empty title="Disponível na visão do gestor">
      Este módulo está disponível somente para gestores autorizados.
    </Empty>
  );
}
export function Dashboard() {
  const { state, role, inventoryStatus } = useStore();
  const { profile } = useAuth();
  const [period, setPeriod] = useState("30");
  const start = new Date();
  start.setDate(start.getDate() - Number(period) + 1);
  const sales = state.sales.filter(
    (s) =>
      s.date >= start.toISOString().slice(0, 10) &&
      role === "owner" || s.seller === profile?.display_name,
  );
  const m = metrics(sales);
  const models = [...new Set(state.bikes.map((b) => `${b.brand} ${b.model}`))];
  const low = models.filter(
    (name) =>
      state.bikes.filter(
        (b) => `${b.brand} ${b.model}` === name && b.status === "Disponível",
      ).length <= state.settings.lowStock,
  );
  const chart = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = d.toLocaleDateString("en-CA");
    return {
      name: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      value: metrics(sales.filter((s) => s.date.startsWith(key))).revenue,
    };
  });
  return (
    <>
      <PageTitle
        title={
          role === "owner" ? "Seu negócio, por inteiro." : "Seu dia comercial."
        }
        description="Acompanhe os exemplos de estoque e as operações registradas nesta revisão."
        action={
          <label>
            Período
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="1">Hoje</option>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="365">Último ano</option>
            </select>
          </label>
        }
      />
      <div className="metrics">
        <Metric
          label="Faturamento confirmado"
          value={money(m.revenue)}
          help="Somente vendas com confirmação financeira"
        />
        <Metric
          label="Vendas concluídas"
          value={String(m.count)}
          help="Operações confirmadas no período"
        />
        <Metric
          label="Ticket médio"
          value={money(m.ticket)}
          help="Faturamento ÷ vendas confirmadas"
        />
        <Metric
          label="Motos disponíveis"
          value={inventoryStatus === "loading" || inventoryStatus === "not-loaded"
            ? "…"
            : inventoryStatus === "error"
              ? "—"
              : String(state.bikes.filter((b) => b.status === "Disponível").length)}
          help="Unidades no catálogo atual"
        />
        <Metric
          label="Lucro bruto"
          value={grossProfitMetrics(state.sales).grossProfit === null ? "—" : money(grossProfitMetrics(state.sales).grossProfit!)}
          help={grossProfitMetrics(state.sales).grossMargin === null ? "Aguardando custo histórico da venda" : `Margem bruta: ${grossProfitMetrics(state.sales).grossMargin!.toFixed(2)}%`}
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-heading">
            <h2>Evolução do faturamento</h2>
            <span className="muted">Últimos 7 dias</span>
          </div>
          {m.count ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid stroke="#303030" vertical={false} />
                  <XAxis dataKey="name" stroke="#aaa" />
                  <YAxis stroke="#aaa" />
                  <Tooltip formatter={(v) => money(Number(v))} />
                  <Bar
                    dataKey="value"
                    name="Confirmado"
                    fill="#c91f24"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty title="Sua primeira venda aparece aqui">
              Registre uma venda e confirme o recebimento para
              visualizar o gráfico.
            </Empty>
          )}
        </section>
        <section className="panel">
          <h2>Seu estoque agora</h2>
          {(
            [
              "Disponível",
              "Em negociação",
              "Reservado",
              "Vendido",
              "Indisponível",
              "Arquivado",
            ] as Status[]
          ).map((status) => (
            <div className="summary-row" key={status}>
              <span>{status}</span>
              <strong>
                {state.bikes.filter((b) => b.status === status).length}
              </strong>
            </div>
          ))}
          <Link to="/painel/estoque" className="text-link">
            Gerenciar estoque <ArrowUpRight size={17} />
          </Link>
        </section>
      </div>
      <section className="panel">
        <h2>Atenção por modelo</h2>
        <p>
          Limite de revisão: até {state.settings.lowStock} unidade(s)
          disponível(is) por modelo.
        </p>
        <div className="chips">
          {low.map((n) => (
            <Badge key={n}>{n}</Badge>
          ))}
        </div>
      </section>
    </>
  );
}
export function Metric({
  label,
  value,
  help,
}: {
  label: string;
  value: string;
  help?: string;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{help}</small>
    </div>
  );
}
export function Stock() {
  const { state, change, role, notify } = useStore();
  const { isAuthenticated } = useAuth();
  const [edit, setEdit] = useState<BikeType | null | undefined>();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [optimizing, setOptimizing] = useState(false);
  async function refresh() {
    setLoading(true); setLoadError("");
    try { const bikes = await loadInventory(); change("Estoque carregado", (s) => ({ ...s, bikes }), false); }
    catch (error) { setLoadError(error instanceof Error ? error.message : "Não foi possível carregar o estoque."); }
    finally { setLoading(false); }
  }
  // The effect intentionally synchronizes the remote inventory after authentication.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { if (isAuthenticated) void refresh(); }, [isAuthenticated]);
  if (edit !== undefined)
    return (
      <BikeForm
        initial={edit}
        onCancel={() => { sessionStorage.removeItem("moreira-bike-draft"); setEdit(undefined); }}
        onSave={async (bike, files, removedImageIds) => {
          try {
            const id = edit ? bike.id : await createMotorcycle(bike);
            const savedBike = { ...bike, id };
            if (edit) await updateMotorcycle(savedBike);
            let imageError = "";
            if (removedImageIds.length) await removeMotorcycleImages(id, removedImageIds);
            if (files.length) { try { await uploadMotorcycleImages(id, files); } catch (error) { imageError = error instanceof Error ? error.message : "Uma ou mais imagens falharam."; } }
            await refresh(); sessionStorage.removeItem("moreira-bike-draft"); setEdit(undefined);
            notify(imageError ? `Motocicleta cadastrada, mas uma ou mais imagens não puderam ser enviadas: ${imageError}` : "Motocicleta salva com sucesso.");
          } catch (error) { notify(error instanceof Error ? `Não foi possível salvar: ${error.message}` : "Não foi possível salvar a motocicleta."); }
        }}
      />
    );
  if (loading) return <div className="empty" role="status">Carregando estoque…</div>;
  if (loadError) return <div className="empty"><h3>Não foi possível carregar o estoque</h3><p>{loadError}</p><button className="button" onClick={() => void refresh()}>Tentar novamente</button></div>;
  const bikes = state.bikes.filter(
    (b) =>
      `${b.brand} ${b.model}`.toLowerCase().includes(search.toLowerCase()) &&
      (!status || b.status === status),
  );
  return (
    <>
      <PageTitle
        title="Estoque"
        description="Cada motocicleta é uma unidade, com identidade e histórico próprios."
        action={
          role === "owner" ? (
            <div className="button-row">
              <button className="button outline" disabled={optimizing} onClick={async () => {
                setOptimizing(true);
                try { const result = await optimizeExistingMotorcycleImages(); notify(result.processed ? `${result.processed} imagem(ns) otimizada(s).` : "Todas as imagens já estão otimizadas."); }
                catch (error) { notify(error instanceof Error ? `Não foi possível otimizar as imagens: ${error.message}` : "Não foi possível otimizar as imagens."); }
                finally { setOptimizing(false); }
              }}>{optimizing ? "Otimizando…" : "Otimizar imagens existentes"}</button>
              <button className="button" onClick={() => setEdit(null)}><Plus size={18} /> Cadastrar motocicleta</button>
            </div>
          ) : null
        }
      />
      <div className="toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            placeholder="Buscar marca ou modelo"
            aria-label="Buscar estoque"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select
          aria-label="Status do estoque"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todos os status</option>
          {[
            "Disponível",
            "Em negociação",
            "Reservado",
            "Vendido",
            "Indisponível",
            "Arquivado",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span>{bikes.length} unidades</span>
      </div>
      <div className="panel">
        {bikes.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Motocicleta</th>
                  <th>Ano / km</th>
                  <th>Preço anunciado</th>
                  <th>Disponibilidade</th>
                  <th>Destaque</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {bikes.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>
                        {b.brand} {b.model}
                      </strong>
                      <small>
                        {b.color} · {b.condition}
                      </small>
                    </td>
                    <td>
                      {b.year}
                      <small>{b.km.toLocaleString("pt-BR")} km</small>
                    </td>
                    <td>{money(b.price)}</td>
                    <td>
                      <Badge>{b.status}</Badge>
                    </td>
                    <td>{b.featured ? "Sim" : "Não"}</td>
                    <td>
                      {role === "owner" ? (
                        <button
                          className="text-button"
                          onClick={() => setEdit(b)}
                        >
                          Editar
                        </button>
                      ) : (
                        "Consulta"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </div>
    </>
  );
}
export function BikeForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: BikeType | null;
  onSave: (b: BikeType, files: File[], removedImageIds: string[]) => Promise<void>;
  onCancel: () => void;
}) {
  const { notify } = useStore();
  const draftKey = "moreira-bike-draft";
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [photoItems, setPhotoItems] = useState<Array<{ src: string; id?: string; file?: File }>>(() => (initial?.photos || []).map((src, index) => ({ src, id: initial?.imageRecords?.[index]?.id })));
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>(initial?.status || "Disponível");
  const [featured, setFeatured] = useState(initial?.featured || false);
  const [isOffer, setIsOffer] = useState(initial?.isOffer || false);
  let draft: Partial<BikeType> = {};
  if (!initial) {
    try { draft = JSON.parse(sessionStorage.getItem(draftKey) || "{}"); } catch { draft = {}; }
  }
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<z.input<typeof bikeSchema>, unknown, z.output<typeof bikeSchema>>(
    { resolver: zodResolver(bikeSchema), defaultValues: initial || { ...emptyBike, ...draft } },
  );
  const watched = watch();
  useEffect(() => {
    if (!initial) sessionStorage.setItem(draftKey, JSON.stringify(watched));
  }, [initial, watched]);
  useEffect(() => () => { photoItems.filter((photo) => photo.src.startsWith("blob:")).forEach((photo) => URL.revokeObjectURL(photo.src)); }, [photoItems]);
  async function upload(files: FileList | null) {
    if (!files) return;
    const good = [...files];
    if (
      good.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5 * 1024 * 1024,
      ) ||
      photoItems.length + good.length > 8
    ) {
      notify("Use até 8 fotos JPEG, PNG ou WebP de até 5 MB cada.");
      return;
    }
    setNewFiles((p) => [...p, ...good]);
    setPhotoItems((p) => [...p, ...good.map((file) => ({ src: URL.createObjectURL(file), file }))]);
  }
  const fields: [keyof z.input<typeof bikeSchema>, string, string][] = [
    ["brand", "Marca", "text"],
    ["model", "Modelo", "text"],
    ["version", "Versão", "text"],
    ["color", "Cor", "text"],
    ["manufacture", "Ano de fabricação", "number"],
    ["year", "Ano-modelo", "number"],
    ["km", "Quilometragem", "number"],
    ["cc", "Cilindrada", "number"],
    ["cost", "Custo de aquisição (R$)", "number"],
    ["price", "Preço anunciado (R$)", "number"],
  ];
  return (
    <>
      <PageTitle
        title={initial ? "Editar motocicleta" : "Cadastrar motocicleta"}
        description="Dados de revisão. Não insira documentos ou dados pessoais reais."
        action={
          <button className="button outline" type="button" onClick={() => { if (!initial && Object.values(watched).some((value) => String(value ?? "").trim())) { if (!window.confirm("Descartar o rascunho desta motocicleta?")) return; } onCancel(); }}>
            Voltar ao estoque
          </button>
        }
      />
      <form
        className="panel edit-form"
        onSubmit={handleSubmit(async (v) => {
          setSaving(true);
          await onSave({
            ...emptyBike,
            ...initial,
            ...v,
            id: initial?.id || uid(),
            photos: initial?.photos || [],
            status,
            featured,
            isOffer,
          }, newFiles, removedImageIds);
          setSaving(false);
        })}
      >
        <h2>Identificação e valores</h2>
        <div className="form-grid">
          {fields.map(([key, label, type]) => (
            <label key={key}>
              {label}
              <input
                type={type}
                step={type === "number" ? "any" : undefined}
                {...register(key)}
              />
              {errors[key] && (
                <span className="error">{errors[key]?.message}</span>
              )}
            </label>
          ))}
          <label>
            Condição
            <select {...register("condition")}>
              <option>Usada</option>
              <option>Nova</option>
            </select>
          </label>
          <label>
            Combustível
            <select {...register("fuel")}>
              <option>Flex</option>
              <option>Gasolina</option>
              <option>Elétrica</option>
            </select>
          </label>
        </div>
        <h2>Apresentação no catálogo</h2>
        <label>
          Descrição
          <textarea {...register("description")} />
        </label>
        <div className="form-grid">
          <label>
            Status comercial
            <select
              value={status}
              disabled={initial?.status === "Vendido"}
              onChange={(e) => setStatus(e.target.value as Status)}
            >
              {[
                "Disponível",
                "Em negociação",
                "Reservado",
                "Indisponível",
                "Arquivado",
                ...(initial?.status === "Vendido" ? ["Vendido"] : []),
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="commercial-classifications">
            <span className="caption">Classificações comerciais</span>
            <label className="checkbox"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Destacar</label>
            <label className="checkbox"><input type="checkbox" checked={isOffer} onChange={(e) => setIsOffer(e.target.checked)} /> Oferta</label>
          </div>
        </div>
        <p className="caption">
          Somente unidades disponíveis aparecem no catálogo. Vendas devem ser
          registradas no módulo comercial.
        </p>
        <h2>Fotos da unidade</h2>
        <label>
          Adicionar fotos (JPEG, PNG, WebP; até 5 MB)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => {
              void upload(e.target.files).catch(() =>
                notify("Não foi possível ler a imagem. Tente novamente."),
              );
              e.target.value = "";
            }}
          />
        </label>
        <div className="photo-editor">
          {photoItems.map((photo, i) => (
            <div key={i}>
              <img src={photo.src} alt={`Foto ${i + 1}`} />
              <button
                type="button"
                onClick={() => {
                  if (photo.id) setRemovedImageIds((ids) => ids.includes(photo.id!) ? ids : [...ids, photo.id!]);
                  if (!photo.id && photo.file) setNewFiles((files) => files.filter((file) => file !== photo.file));
                  setPhotoItems((items) => items.filter((_, n) => n !== i));
                }}
              >
                Remover {i === 0 ? "principal" : i + 1}
              </button>
            </div>
          ))}
        </div>
        <button className="button" type="submit" disabled={saving}>
          {saving ? "Salvando…" : "Salvar motocicleta"}
        </button>
      </form>
    </>
  );
}
/* Legacy negotiation implementation removed from the panel; historical state remains for compatibility.
export function Deals() {
  const { state, change, role, notify } = useStore();
  const [editing, setEditing] = useState<Deal | null | undefined>();
  const deals = state.deals.filter(
    (d) => role === "owner" || d.seller === "Vendedor exemplo",
  );
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const stage = String(data.get("stage"));
    const notes = String(data.get("notes"));
    if (stage === "Cancelada" && notes.trim().length < 5) {
      notify("Informe o motivo do cancelamento nas observações.");
      return;
    }
    const deal: Deal = {
      id: editing?.id || uid(),
      created: editing?.created || today(),
      bikeId: String(data.get("bikeId")),
      customer: String(data.get("customer")).trim(),
      seller:
        role === "seller" ? "Vendedor exemplo" : String(data.get("seller")),
      source: String(data.get("source")) as Deal["source"],
      stage,
      proposal: Number(data.get("proposal")),
      notes,
    };
    change(
      editing ? "Negociação atualizada" : "Negociação registrada",
      (s) => ({
        ...s,
        deals: editing
          ? s.deals.map((d) => (d.id === deal.id ? deal : d))
          : [deal, ...s.deals],
      }),
    );
    setEditing(undefined);
  }
  return (
    <>
      <PageTitle
        title="Negociações"
        description="Do primeiro contato à decisão, acompanhe cada oportunidade."
        action={
          <button className="button" onClick={() => setEditing(null)}>
            <Plus size={18} /> Nova negociação
          </button>
        }
      />
      {editing !== undefined && (
        <form className="panel" onSubmit={save}>
          <h2>{editing ? "Editar negociação" : "Nova negociação"}</h2>
          <div className="form-grid">
            <label>
              Interessado
              <input
                required
                name="customer"
                defaultValue={editing?.customer}
              />
            </label>
            <label>
              Motocicleta
              <select required name="bikeId" defaultValue={editing?.bikeId}>
                {state.bikes
                  .filter(
                    (b) =>
                      b.status === "Disponível" || b.id === editing?.bikeId,
                  )
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.brand} {b.model}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Responsável
              <select
                name="seller"
                defaultValue={editing?.seller || "Vendedor exemplo"}
                disabled={role === "seller"}
              >
                {state.members
                  .filter((m) => m.active)
                  .map((m) => (
                    <option key={m.id}>{m.name}</option>
                  ))}
              </select>
            </label>
            <label>
              Origem
              <select name="source" defaultValue={editing?.source}>
                <option>Site</option>
                <option>Balcão</option>
              </select>
            </label>
            <label>
              Situação
              <select name="stage" defaultValue={editing?.stage || "Aberta"}>
                {stages
                  .filter((s) => s !== "Concluída")
                  .map((s) => (
                    <option key={s}>{s}</option>
                  ))}
              </select>
            </label>
            <label>
              Proposta (R$)
              <input
                name="proposal"
                type="number"
                min="0"
                step="0.01"
                required
                defaultValue={editing?.proposal || 0}
              />
            </label>
          </div>
          <label>
            Observações / motivo de cancelamento
            <textarea name="notes" defaultValue={editing?.notes} />
          </label>
          <div className="actions">
            <button className="button">Salvar negociação</button>
            <button
              type="button"
              className="button outline"
              onClick={() => setEditing(undefined)}
            >
              Cancelar edição
            </button>
          </div>
        </form>
      )}
      <div className="kanban">
        {stages.map((stage) => (
          <section key={stage}>
            <h2>
              {stage}{" "}
              <span>{deals.filter((d) => d.stage === stage).length}</span>
            </h2>
            {deals
              .filter((d) => d.stage === stage)
              .map((d) => (
                <article key={d.id}>
                  <h3>{d.customer}</h3>
                  <p>{state.bikes.find((b) => b.id === d.bikeId)?.model}</p>
                  <strong>{money(d.proposal)}</strong>
                  <p>
                    {d.source} · {d.seller}
                  </p>
                  {!["Concluída", "Cancelada"].includes(d.stage) && (
                    <button
                      className="text-button"
                      onClick={() => setEditing(d)}
                    >
                      Atualizar negociação <ArrowUpRight size={14} />
                    </button>
                  )}
                </article>
              ))}
          </section>
        ))}
      </div>
    </>
  );
}
*/
export function Sales() {
  const { state, change, role, notify, refreshAdminInventory } = useStore();
  const { user } = useAuth();
  const [create, setCreate] = useState(false);
  const [trade, setTrade] = useState(false);
  const [saving, setSaving] = useState(false);
  const [amount, setAmount] = useState("");
  const [assessment, setAssessment] = useState("");
  const draft = useRef<{ key: string; id: string } | null>(null);
  const difference = saleCents(Number(amount)) - saleCents(Number(assessment));
  function closeSale() {
    setCreate(false);
    setTrade(false);
    setSaleBikeId("");
    setSaleSellerId("");
    setAmount("");
    setAssessment("");
    draft.current = null;
  }
  const [cancel, setCancel] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [saleBikeId, setSaleBikeId] = useState("");
  const [saleSellerId, setSaleSellerId] = useState("");
  const [salesProfiles, setSalesProfiles] = useState<Array<{ id: string; name: string; email: string; role: "owner" | "seller"; active: boolean }>>([]);
  const [profilesLoading, setProfilesLoading] = useState(true);
  const [profilesError, setProfilesError] = useState("");
  const [reversing, setReversing] = useState(false);
  useEffect(() => {
    let active = true;
    void loadSalesProfiles().then((profiles) => {
      if (active) setSalesProfiles(profiles);
    }).catch((error) => {
      if (active) setProfilesError(error instanceof Error ? error.message : "Não foi possível carregar os vendedores.");
    }).finally(() => active && setProfilesLoading(false));
    return () => { active = false; };
  }, []);
  const loggedProfile = salesProfiles.find((profile) => profile.id === user?.id);
  const sales = state.sales.filter((s) => role === "owner" || s.seller === loggedProfile?.name);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (saving) return;
    const incoming = trade ? {
      brand: String(data.get("tradeBrand") ?? ""),
      model: String(data.get("tradeModel") ?? ""),
      year: Number(data.get("tradeYear")),
      cost: Number(data.get("tradeValue")),
      price: Number(data.get("tradePrice")),
    } : undefined;
    const sale: Sale = {
      id: uid(),
      bikeId: saleBikeId,
      customer: String(data.get("customer")),
      seller: (role === "seller" ? loggedProfile : salesProfiles.find((profile) => profile.id === String(data.get("seller"))))?.name ?? "",
      sellerId: role === "seller" ? loggedProfile?.id : String(data.get("seller") || saleSellerId || "") || undefined,
      source: String(data.get("source")),
      method: String(data.get("method")),
      amount: Number(data.get("amount")),
      confirmed: data.get("confirmed") === "on",
      status: "Concluída",
      date: today(),
      tradeValue: incoming?.cost || 0,
    };
    try {
      if (!user?.id) throw new Error("Sessão comercial não disponível.");
      if (incoming) {
        // Only changes to persisted draft/payment fields require a new draft.
        const key = JSON.stringify([user.id, sale.bikeId, sale.customer, sale.sellerId, sale.source, sale.method, sale.amount, sale.tradeValue]);
        if (draft.current?.key === key) sale.id = draft.current.id;
        else draft.current = { key, id: sale.id };
      }
      setSaving(true);
      await persistSale(sale, user.id, incoming);
      await refreshAdminInventory();
      notify("Venda registrada e confirmada.");
      closeSale();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Não foi possível registrar a venda. Confira os dados e tente novamente.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Vendas e trocas"
        description="Confirmação financeira separada da conclusão comercial. Operações ilustrativas."
        action={
          <button className="button" onClick={() => setCreate(true)}>
            <Plus size={18} /> Registrar venda
          </button>
        }
      />
      {create && (
        <form className="panel" onSubmit={submit}>
          <h2>Nova venda</h2>
          <div className="form-grid">
            <label>
              Motocicleta
              <MotorcycleSearchSelect name="bikeId" required items={state.bikes.filter((b) => ["Disponível", "Em negociação", "Reservado"].includes(b.status))} selectedId={saleBikeId} onChange={setSaleBikeId} />
            </label>
            <label>
              Cliente
              <input name="customer" required />
            </label>
            <label>
              Vendedor
              <select
                name="seller"
                disabled={role === "seller"}
                defaultValue={loggedProfile?.id ?? ""}
                onChange={(event) => setSaleSellerId(event.target.value)}
              >
                <option value="">{profilesLoading ? "Carregando vendedores…" : "Selecione o vendedor"}</option>
                {salesProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
              </select>
            </label>
            <label>
              Origem
              <select name="source">
                <option>Site</option>
                <option>Balcão</option>
              </select>
            </label>
            <label>
              Valor final negociado (R$)
              <input
                name="amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
                type="number"
                min="0.01"
                step="0.01"
              />
            </label>
            <label>
              Modalidade
              <select name="method">
                {methods.filter((method) => !trade || method !== "Pagamento misto").map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>
          {profilesError && <p className="simulation-error" role="alert">Não foi possível carregar os vendedores: {profilesError}</p>}
          <label className="checkbox">
            <input
              type="checkbox"
              checked={trade}
              onChange={(e) => { setTrade(e.target.checked); setAssessment(""); }}
            />{" "}
            Receber uma moto como parte do pagamento
          </label>
          {trade && (
            <fieldset>
              <legend>Motocicleta recebida na troca</legend>
              <div className="form-grid">
                {[
                  ["tradeBrand", "Marca", "text"],
                  ["tradeModel", "Modelo", "text"],
                  ["tradeYear", "Ano", "number"],
                  ["tradeValue", "Valor atribuído (R$)", "number"],
                  ["tradePrice", "Preço futuro anunciado (R$)", "number"],
                ].map(([name, label, type]) => (
                  <label key={name}>
                    {label}
                    <input
                      required
                      name={name}
                      onChange={name === "tradeValue" ? (event) => setAssessment(event.target.value) : undefined}
                      type={type}
                      min={
                        name === "tradeYear"
                          ? 1950
                          : type === "number"
                            ? name === "tradePrice" ? 0 : 0.01
                            : undefined
                      }
                      max={
                        name === "tradeYear"
                          ? new Date().getFullYear() + 2
                          : undefined
                      }
                      step={name === "tradeYear" ? 1 : type === "number" ? 0.01 : undefined}
                    />
                  </label>
                ))}
              </div>
              <p aria-live="polite">
                {difference < 0 ? "A troca não pode ultrapassar o valor da venda." :
                  <strong>Diferença financeira: {amount && assessment ? money(difference / 100) : "—"}</strong>}
              </p>
              <p className="caption">
                A moto recebida entra como indisponível. O preço futuro não compõe o pagamento.
              </p>
            </fieldset>
          )}
          {(role === "owner" || trade) && (
            <label className="checkbox">
              <input type="checkbox" name="confirmed" required={trade} /> Confirmar recebimento
              integral (incluindo troca, se houver)
            </label>
          )}
          <p className="caption">
            {trade ? "Confirme que recebeu a moto e a diferença financeira antes de concluir a venda."
              : "O faturamento inclui o valor total somente após confirmação integral. Vendedores registram vendas pendentes de confirmação pelo gestor."}
          </p>
          <div className="actions">
            <button className="button" disabled={saving || !saleBikeId || profilesLoading || (role === "seller" && !loggedProfile)}>{saving ? "Registrando…" : "Registrar venda na revisão"}</button>
            <button
              type="button"
              className="button outline"
              disabled={saving}
              onClick={closeSale}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
      {cancel && (
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            if (reversing) return;
            try {
              const saleToReverse = state.sales.find((sale) => sale.id === cancel);
              if (!saleToReverse) throw new Error("Venda não encontrada.");
              setReversing(true);
              await reversePersistedSale(saleToReverse.id, reason);
              await refreshAdminInventory();
              setCancel(null);
              setReason("");
              notify("Venda revertida com sucesso.");
            } catch (e) {
              notify((e as Error).message);
            } finally {
              setReversing(false);
            }
          }}
        >
          <h2>Reverter venda</h2>
          <p>
            O histórico será preservado e a unidade vendida voltará a ficar
            disponível. Se houver troca já movimentada, a reversão será
            bloqueada.
          </p>
          <label>
            Motivo obrigatório
            <textarea
              required
              minLength={5}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="actions">
            <button className="button" disabled={reversing || reason.trim().length < 1}>
              {reversing ? "Revertendo..." : "Confirmar reversão"}
            </button>
            <button
              type="button"
              className="button outline"
              disabled={reversing}
              onClick={() => setCancel(null)}
            >
              Manter venda
            </button>
          </div>
        </form>
      )}
      <div className="panel">
        {sales.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data / cliente</th>
                  <th>Veículo</th>
                  <th>Valor / pagamento</th>
                  <th>Recebimento</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {day(s.date)}
                      <small>{s.customer}</small>
                    </td>
                    <td>
                      {state.bikes.find((b) => b.id === s.bikeId)?.model}
                      {s.tradeId && (
                        <small>
                          Troca: {money(s.tradeValue)}
                          <br />
                          Diferença: {money(s.amount - s.tradeValue)}
                        </small>
                      )}
                    </td>
                    <td>
                      {money(s.amount)}
                      <small>{s.method}</small>
                    </td>
                    <td>{s.confirmed ? "Confirmado" : "Pendente"}</td>
                    <td>
                      <Badge>{s.status}</Badge>
                      {s.reason && <small>{s.reason}</small>}
                    </td>
                    <td>
                      {role === "owner" && s.status === "Concluída" && (
                        <div className="table-actions">
                          {!s.confirmed && (
                            <button
                              className="text-button"
                              onClick={async () => {
                                try {
                                  await confirmPersistedSale(s.id);
                                  change("Recebimento confirmado", (st) => ({ ...st, sales: st.sales.map((x) => x.id === s.id ? { ...x, confirmed: true } : x) }));
                                } catch (error) { notify(error instanceof Error ? `Não foi possível confirmar o recebimento: ${error.message}` : "Não foi possível confirmar o recebimento."); }
                              }}
                            >
                              Confirmar recebimento
                            </button>
                          )}
                          <button
                            className="text-button"
                            onClick={() => setCancel(s.id)}
                          >
                            Reverter
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Nenhuma venda registrada">
            Registre uma venda ilustrativa para avaliar seus efeitos no estoque
            e nos indicadores.
          </Empty>
        )}
      </div>
    </>
  );
}
/* Purchases module removed from the panel; acquisitions remain in the domain for compatibility.
export function Purchases() {
  const { state, change } = useStore();
  const [adding, setAdding] = useState(false);
  return (
    <OwnerOnly>
      {adding ? (
        <BikeForm
          initial={null}
          onCancel={() => setAdding(false)}
          onSave={async (bike) => {
            change("Compra registrada", (s) => ({
              ...s,
              bikes: [bike, ...s.bikes],
              acquisitions: [
                {
                  id: uid(),
                  bikeId: bike.id,
                  cost: bike.cost,
                  origin: "Compra direta",
                  date: today(),
                },
                ...s.acquisitions,
              ],
            }));
            setAdding(false);
          }}
        />
      ) : (
        <>
          <PageTitle
            title="Compras e entradas"
            description="Aquisições diretas e unidades recebidas em troca."
            action={
              <button className="button" onClick={() => setAdding(true)}>
                <Plus size={18} /> Registrar compra
              </button>
            }
          />
          <div className="panel">
            {state.acquisitions.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Unidade</th>
                      <th>Origem</th>
                      <th>Custo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.acquisitions.map((a) => (
                      <tr key={a.id}>
                        <td>{day(a.date)}</td>
                        <td>
                          {state.bikes.find((b) => b.id === a.bikeId)?.model}
                        </td>
                        <td>{a.origin}</td>
                        <td>{money(a.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="Nenhuma aquisição registrada" />
            )}
          </div>
        </>
      )}
    </OwnerOnly>
  );
}
*/
