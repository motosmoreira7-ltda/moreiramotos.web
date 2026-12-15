import { useState } from "react";
import { Download, Plus } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { useStore } from "./store";
import { PageTitle, Empty, Badge } from "./ui";
import { OwnerOnly, Metric, methods } from "./Admin";
import { day, metrics, money, reportSales, today, uid } from "./domain";
import { validatePaymentSettings } from "./simulation";
const buildReport: typeof import("./report").buildReport = (...args) =>
  import("./report").then((m) => m.buildReport(...args));
export function Reports() {
  const { state, notify } = useStore();
  const [filter, setFilter] = useState({
    start: today().slice(0, 7) + "-01",
    end: today(),
    seller: "",
    source: "",
    method: "",
    status: "",
  });
  const sales = reportSales(state.sales, filter);
  const m = metrics(sales);
  function preset(days: number) {
    const d = new Date();
    d.setDate(d.getDate() - days + 1);
    setFilter({
      ...filter,
      start: d.toLocaleDateString("en-CA"),
      end: today(),
    });
  }
  const origins = ["Site", "Balcão"].map((name) => ({
    name,
    value: metrics(sales.filter((s) => s.source === name)).revenue,
  }));
  return (
    <OwnerOnly>
      <PageTitle
        title="Relatórios"
        description="Filtros e totais calculados a partir das operações desta sessão."
        action={
          <button
            className="button"
            onClick={() => {
              void buildReport(state, sales, filter)
                .then((doc) =>
                  doc.save(`moreira-motos-${filter.start}-${filter.end}.pdf`),
                )
                .catch(() =>
                  notify(
                    "Não foi possível gerar o PDF. Revise os dados e tente novamente.",
                  ),
                );
            }}
          >
            <Download size={18} /> Exportar PDF
          </button>
        }
      />
      <div className="panel">
        <div className="chips">
          <button className="button outline" onClick={() => preset(1)}>
            Hoje
          </button>
          <button className="button outline" onClick={() => preset(7)}>
            7 dias
          </button>
          <button className="button outline" onClick={() => preset(30)}>
            30 dias
          </button>
          <button
            className="button outline"
            onClick={() =>
              setFilter({
                ...filter,
                start: today().slice(0, 7) + "-01",
                end: today(),
              })
            }
          >
            Mês atual
          </button>
        </div>
        <div className="form-grid report-filters">
          <label>
            Início
            <input
              type="date"
              value={filter.start}
              max={filter.end}
              onChange={(e) => setFilter({ ...filter, start: e.target.value })}
            />
          </label>
          <label>
            Fim
            <input
              type="date"
              value={filter.end}
              min={filter.start}
              onChange={(e) => setFilter({ ...filter, end: e.target.value })}
            />
          </label>
          <label>
            Vendedor
            <select
              value={filter.seller}
              onChange={(e) => setFilter({ ...filter, seller: e.target.value })}
            >
              <option value="">Todos</option>
              {state.members.map((m) => (
                <option key={m.id}>{m.name}</option>
              ))}
            </select>
          </label>
          <label>
            Origem
            <select
              value={filter.source}
              onChange={(e) => setFilter({ ...filter, source: e.target.value })}
            >
              <option value="">Todas</option>
              <option>Site</option>
              <option>Balcão</option>
            </select>
          </label>
          <label>
            Pagamento
            <select
              value={filter.method}
              onChange={(e) => setFilter({ ...filter, method: e.target.value })}
            >
              <option value="">Todos</option>
              {methods.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            >
              <option value="">Todos</option>
              <option>Concluída</option>
              <option>Cancelada</option>
            </select>
          </label>
        </div>
      </div>
      <div className="metrics">
        <Metric label="Faturamento confirmado" value={money(m.revenue)} />
        <Metric label="Vendas confirmadas" value={String(m.count)} />
        <Metric label="Ticket médio" value={money(m.ticket)} />
        <Metric
          label="Canceladas"
          value={String(sales.filter((s) => s.status === "Cancelada").length)}
        />
      </div>
      <div className="panel">
        <h2>Vendas no período</h2>
        {sales.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Unidade</th>
                  <th>Vendedor</th>
                  <th>Origem</th>
                  <th>Pagamento</th>
                  <th>Valor</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td>{day(s.date)}</td>
                    <td>{state.bikes.find((b) => b.id === s.bikeId)?.model}</td>
                    <td>{s.seller}</td>
                    <td>{s.source}</td>
                    <td>{s.method}</td>
                    <td>{money(s.amount)}</td>
                    <td>
                      {s.status} / {s.confirmed ? "Confirmado" : "Pendente"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Nenhuma venda neste período">
            Os relatórios serão preenchidos conforme você registrar operações na
            revisão.
          </Empty>
        )}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <h2>Faturamento por origem</h2>
          {m.count ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={origins}>
                  <XAxis dataKey="name" stroke="#aaa" />
                  <YAxis stroke="#aaa" />
                  <Tooltip formatter={(v) => money(Number(v))} />
                  <Bar dataKey="value" fill="#c91f24" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p>Nenhum recebimento confirmado no período.</p>
          )}
        </section>
        <section className="panel">
          <h2>Modalidades de pagamento</h2>
          {methods.map((name) => (
            <div className="summary-row" key={name}>
              <span>{name}</span>
              <strong>
                {money(metrics(sales.filter((s) => s.method === name)).revenue)}
              </strong>
            </div>
          ))}
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <h2>Desempenho por vendedor</h2>
          {state.members.map((user) => (
            <div className="summary-row" key={user.id}>
              <span>{user.name}</span>
              <strong>
                {money(
                  metrics(sales.filter((s) => s.seller === user.name)).revenue,
                )}
              </strong>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Modelos vendidos</h2>
          {[
            ...new Set(
              sales
                .filter((s) => s.status === "Concluída")
                .map((s) => state.bikes.find((b) => b.id === s.bikeId)?.model),
            ),
          ].map((model) => (
            <div className="summary-row" key={model}>
              <span>{model}</span>
              <strong>
                {
                  sales.filter(
                    (s) =>
                      s.status === "Concluída" &&
                      state.bikes.find((b) => b.id === s.bikeId)?.model ===
                        model,
                  ).length
                }
              </strong>
            </div>
          ))}
          {!sales.length && <p>Sem vendas no período.</p>}
        </section>
      </div>
      <section className="panel">
        <h2>Estoque atual</h2>
        <p>Posição atual, independente do período de vendas.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Modelo</th>
                <th>Status</th>
                <th>Entrada</th>
                <th>Dias no estoque</th>
              </tr>
            </thead>
            <tbody>
              {state.bikes
                .filter((b) => b.status !== "Arquivado")
                .map((b) => (
                  <tr key={b.id}>
                    <td>
                      {b.brand} {b.model}
                    </td>
                    <td>{b.status}</td>
                    <td>{day(b.created)}</td>
                    <td>
                      {Math.max(
                        0,
                        Math.floor(
                          (new Date(today() + "T12:00:00").getTime() -
                            new Date(b.created + "T12:00:00").getTime()) /
                            86400000,
                        ),
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </OwnerOnly>
  );
}
export function Team() {
  const { state, change, notify } = useStore();
  return (
    <OwnerOnly>
      <PageTitle
        title="Equipe"
        description="Revise os perfis de acesso. Convites reais serão feitos por um serviço seguro após integração."
      />
      <div className="panel">
        <h2>Adicionar vendedor de exemplo</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const d = new FormData(form);
            const email = String(d.get("email")).trim().toLowerCase();
            if (state.members.some((m) => m.email.toLowerCase() === email)) {
              notify("Este e-mail já está na equipe de revisão.");
              return;
            }
            change("Vendedor incluído na revisão", (s) => ({
              ...s,
              members: [
                ...s.members,
                {
                  id: uid(),
                  name: String(d.get("name")).trim(),
                  email,
                  role: "seller",
                  active: true,
                },
              ],
            }));
            form.reset();
          }}
        >
          <div className="two-col">
            <label>
              Nome de exemplo
              <input required name="name" />
            </label>
            <label>
              E-mail de exemplo
              <input
                required
                type="email"
                name="email"
                placeholder="vendedor@example.com"
              />
            </label>
          </div>
          <p className="caption">
            Nenhum e-mail será enviado e nenhuma conta será criada no backend.
          </p>
          <button className="button">
            <Plus size={17} /> Adicionar à revisão
          </button>
        </form>
      </div>
      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Integrante</th>
                <th>Perfil</th>
                <th>Estado</th>
                <th>Negociações</th>
                <th>Acesso</th>
              </tr>
            </thead>
            <tbody>
              {state.members.map((m) => (
                <tr key={m.id}>
                  <td>
                    {m.name}
                    <small>{m.email}</small>
                  </td>
                  <td>{m.role === "owner" ? "Gestor" : "Vendedor"}</td>
                  <td>
                    <Badge>{m.active ? "Ativo" : "Desativado"}</Badge>
                  </td>
                  <td>
                    {state.deals.filter((d) => d.seller === m.name).length}
                  </td>
                  <td>
                    {m.role === "seller" ? (
                      <button
                        className="text-button"
                        onClick={() =>
                          change("Acesso do vendedor atualizado", (s) => ({
                            ...s,
                            members: s.members.map((x) =>
                              x.id === m.id ? { ...x, active: !x.active } : x,
                            ),
                          }))
                        }
                      >
                        {m.active ? "Desativar" : "Reativar"}
                      </button>
                    ) : (
                      "Gestor principal"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </OwnerOnly>
  );
}
export function Configuration() {
  const { state, change, notify, reset } = useStore();
  const [logo, setLogo] = useState(state.settings.logo);
  const [resetOpen, setResetOpen] = useState(false);
  return (
    <OwnerOnly>
      <PageTitle
        title="Configurações"
        description="Identidade e informações comerciais. As alterações aparecem no catálogo durante esta sessão."
      />
      <form
        className="panel edit-form"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const instagram = String(d.get("instagram"));
          try {
            if (new URL(instagram).protocol !== "https:") throw new Error();
          } catch {
            notify("Informe uma URL HTTPS válida para o Instagram.");
            return;
          }
          change("Configurações atualizadas", (s) => ({
            ...s,
            settings: {
              ...s.settings,
              name: String(d.get("name")),
              whatsapp: String(d.get("whatsapp")),
              instagram,
              address: String(d.get("address")),
              hours: String(d.get("hours")),
              about: String(d.get("about")),
              lowStock: Number(d.get("lowStock")),
              logo,
            },
          }));
        }}
      >
        <h2>Identidade da loja</h2>
        <div className="form-grid">
          <label>
            Nome comercial
            <input required name="name" defaultValue={state.settings.name} />
          </label>
          <label>
            WhatsApp (país + DDD + número)
            <input
              required
              name="whatsapp"
              pattern="[0-9]{10,15}"
              defaultValue={state.settings.whatsapp}
            />
          </label>
          <label>
            Instagram
            <input
              type="url"
              required
              name="instagram"
              defaultValue={state.settings.instagram}
            />
          </label>
          <label>
            Limite de atenção por modelo
            <input
              type="number"
              min="0"
              step="1"
              required
              name="lowStock"
              defaultValue={state.settings.lowStock}
            />
          </label>
        </div>
        <label>
          Arquivo original da logomarca
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (
                !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
                f.size > 5 * 1024 * 1024
              ) {
                notify("Escolha PNG, JPEG ou WebP com até 5 MB.");
                return;
              }
              const r = new FileReader();
              r.onload = () => setLogo(String(r.result));
              r.readAsDataURL(f);
            }}
          />
        </label>
        {logo && (
          <img
            className="logo-preview"
            src={logo}
            alt="Prévia da logomarca original"
          />
        )}
        <p className="caption">
          O nome em texto é provisório. A imagem original será exibida sem
          redesenho ou distorção.
        </p>
        <h2>Informações públicas</h2>
        <label>
          Endereço
          <input
            name="address"
            defaultValue={state.settings.address}
            placeholder="A informar pelo gestor"
          />
        </label>
        <label>
          Horários
          <input
            name="hours"
            defaultValue={state.settings.hours}
            placeholder="A informar pelo gestor"
          />
        </label>
        <label>
          Texto institucional
          <textarea name="about" defaultValue={state.settings.about} />
        </label>
        <button className="button">Salvar configurações na revisão</button>
      </form>
      <PaymentSettingsPanel />
      <div className="panel">
        <h2>Reiniciar demonstração</h2>
        <p>Descarta somente as alterações em memória desta sessão.</p>
        {resetOpen ? (
          <div className="actions">
            <button
              className="button"
              onClick={() => {
                reset();
                setResetOpen(false);
              }}
            >
              Confirmar reinício
            </button>
            <button
              className="button outline"
              onClick={() => setResetOpen(false)}
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button className="button outline" onClick={() => setResetOpen(true)}>
            Reiniciar dados de exemplo
          </button>
        )}
      </div>
    </OwnerOnly>
  );
}
function PaymentSettingsPanel() {
  const { state, change, notify } = useStore();
  const payment = state.settings.payment;
  const [draft, setDraft] = useState(JSON.stringify(payment, null, 2));
  return <section className="panel payment-settings"><h2>Condições de pagamento</h2><p>Configure somente parâmetros comerciais aprovados pela Moreira Motos. Nenhuma taxa ou desconto é preenchido automaticamente.</p><p className="caption">Formato avançado da revisão: valores monetários em centavos. Exemplo de regra: <code>{`{ "installments": 12, "adjustmentCents": 0 }`}</code>. As regras internas não são enviadas ao catálogo público.</p><textarea aria-label="Configuração de condições de pagamento" value={draft} onChange={(event) => setDraft(event.target.value)} rows={16}/><div className="actions"><button className="button" onClick={() => { try { const next = JSON.parse(draft); validatePaymentSettings(next); change("Condições de pagamento atualizadas", (current) => ({ ...current, settings: { ...current.settings, payment: next } })); } catch (error) { notify(error instanceof Error ? error.message : "JSON de condições inválido."); } }}>Salvar condições</button><span className="caption">Gestor autorizado. Vendedores utilizam as regras, mas não podem alterá-las.</span></div></section>;
}
export function AuditLog() {
  const { state } = useStore();
  return (
    <OwnerOnly>
      <PageTitle
        title="Histórico de operações"
        description="Eventos desta sessão de revisão. A auditoria persistente será implementada no banco."
      />
      <div className="panel">
        {state.audit.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Responsável</th>
                  <th>Operação</th>
                </tr>
              </thead>
              <tbody>
                {state.audit.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.date).toLocaleString("pt-BR")}</td>
                    <td>{a.actor}</td>
                    <td>{a.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Nenhuma alteração registrada">
            As operações feitas no painel aparecerão aqui.
          </Empty>
        )}
      </div>
    </OwnerOnly>
  );
}
