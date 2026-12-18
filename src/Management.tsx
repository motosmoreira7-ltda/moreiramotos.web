/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Banknote, Bold, ChevronDown, CreditCard, Download, Heading2, Heading3, Italic, Landmark, Link as LinkIcon, List, ListOrdered, Percent, WalletCards } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { useStore } from "./store";
import { useAuth } from "./auth";
import { loadPaymentSettings, removePublicFile, saveCompanySettings, savePaymentSettings, uploadCompanyLogo, validateCompanyLogo } from "./supabase-data";
import { PageTitle, Empty } from "./ui";
import { OwnerOnly, Metric, methods } from "./Admin";
import { day, grossMarginPercent, grossProfitCents, grossProfitMetrics, metrics, money, reportSales, today, type PaymentMethod, type PaymentSettings } from "./domain";
import { validatePaymentSettings } from "./simulation";
import { SimulationPanel } from "./Simulation";
import { MarkdownContent } from "./markdown";
import { COMPANY_SETTINGS_DRAFT_KEY, hasCompanySettingsChanges, hasDraft, mergeCompanySettingsDraft } from "./drafts";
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
        <Metric
          label="Lucro bruto"
          value={grossProfitMetrics(sales).grossProfit === null ? "—" : money(grossProfitMetrics(sales).grossProfit!)}
          help={grossProfitMetrics(sales).grossMargin === null ? "Sem custo histórico disponível" : `Margem bruta: ${grossProfitMetrics(sales).grossMargin!.toFixed(2)}%`}
        />
      </div>
      <div className="panel">
        <h2>Vendas no período</h2>
        {sales.length ? (
          <>
            <div className="table-wrap report-sales-table">
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Unidade</th>
                    <th>Vendedor</th>
                    <th>Origem</th>
                    <th>Pagamento</th>
                    <th>Valor</th>
                    <th>Lucro bruto</th>
                    <th>Margem</th>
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
                      <td>{grossProfitCents(s) === null ? "—" : money(grossProfitCents(s)! / 100)}</td>
                      <td>{grossMarginPercent(s) === null ? "—" : `${grossMarginPercent(s)!.toFixed(2)}%`}</td>
                      <td>{s.status} / {s.confirmed ? "Confirmado" : "Pendente"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="report-sales-mobile">
              {sales.map((s) => (
                <article className="report-sale-card" key={s.id}>
                  <div><span>Data</span><strong>{day(s.date)}</strong></div>
                  <div><span>Unidade</span><strong>{state.bikes.find((b) => b.id === s.bikeId)?.model || "—"}</strong></div>
                  <div><span>Vendedor</span><strong>{s.seller || "—"}</strong></div>
                  <div><span>Origem</span><strong>{s.source}</strong></div>
                  <div><span>Pagamento</span><strong>{s.method}</strong></div>
                  <div><span>Valor</span><strong>{money(s.amount)}</strong></div>
                  <div><span>Lucro bruto</span><strong>{grossProfitCents(s) === null ? "—" : money(grossProfitCents(s)! / 100)}</strong></div>
                  <div><span>Margem</span><strong>{grossMarginPercent(s) === null ? "—" : `${grossMarginPercent(s)!.toFixed(2)}%`}</strong></div>
                  <div><span>Situação</span><strong>{s.status} / {s.confirmed ? "Confirmado" : "Pendente"}</strong></div>
                </article>
              ))}
            </div>
          </>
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
export function Configuration() {
  const { state, change, notify } = useStore();
  const { user } = useAuth();
  const draftKey = COMPANY_SETTINGS_DRAFT_KEY;
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState(state.settings.logo);
  const [form, setForm] = useState(() => {
    return mergeCompanySettingsDraft(state.settings, sessionStorage.getItem(draftKey));
  });
  const [dirty, setDirty] = useState(() => hasDraft(sessionStorage.getItem(draftKey)));
  const [saving, setSaving] = useState(false);
  const aboutRef = useRef<HTMLTextAreaElement>(null);
  const [aboutMode, setAboutMode] = useState<"write" | "preview">("write");
  const hasChanges = hasCompanySettingsChanges(form, state.settings, Boolean(logoFile));
  // Sync remote settings into the clean form; never overwrite an active draft.
  useEffect(() => {
    if (!dirty && !sessionStorage.getItem(draftKey)) setForm(state.settings);
  }, [state.settings, dirty, draftKey]);
  useEffect(() => {
    if (!dirty && !sessionStorage.getItem(draftKey)) setLogoPreview(state.settings.logo);
  }, [state.settings.logo, dirty, draftKey]);
  useEffect(() => () => { if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview); }, [logoPreview]);
  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    const next = { ...form, [key]: value };
    setForm(next); setDirty(true); sessionStorage.setItem(draftKey, JSON.stringify(next));
  }
  function formatAbout(kind: "bold" | "italic" | "h2" | "h3" | "ul" | "ol" | "link") {
    const textarea = aboutRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart; const end = textarea.selectionEnd;
    const selected = form.about.slice(start, end);
    const values = { bold: ["**", "**", "texto em negrito"], italic: ["*", "*", "texto em itálico"], h2: ["## ", "", "Título"], h3: ["### ", "", "Subtítulo"], link: ["[", "](https://)", "texto do link"] } as const;
    let replacement = ""; let cursor = 0;
    if (kind === "ul" || kind === "ol") {
      const lines = (selected || "Item").split("\n"); replacement = lines.map((line, i) => `${kind === "ul" ? "-" : `${i + 1}.`} ${line}`).join("\n"); cursor = replacement.length;
    } else { const [before, after, fallback] = values[kind]; const text = selected || fallback; replacement = `${before}${text}${after}`; cursor = replacement.length; if (!selected && kind === "link") cursor = before.length + text.length + 2; }
    const next = form.about.slice(0, start) + replacement + form.about.slice(end); updateField("about", next);
    requestAnimationFrame(() => { textarea.focus(); textarea.setSelectionRange(start + cursor, start + cursor); });
  }
  function discardDraft() {
    sessionStorage.removeItem(draftKey); setForm(state.settings); setDirty(false);
  }
  return (
    <OwnerOnly>
      <PageTitle
        title="Configurações"
        description="Identidade e informações comerciais. As alterações aparecem no catálogo durante esta sessão."
      />
      <form
        className="panel edit-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const instagram = form.instagram;
          if (!/^@[a-z0-9._]+$/i.test(instagram) && !/^https:\/\//i.test(instagram)) {
            notify("Informe um @usuário ou uma URL HTTPS válida para o Instagram.");
            return;
          }
          let uploadedLogo: { path: string; publicUrl: string } | null = null;
          const nextSettings = { ...state.settings, ...form, instagram, lowStock: Number(form.lowStock), logo: logoPreview };
          if (!user) { notify("Sua sessão não está disponível."); return; }
          try {
            setSaving(true);
            if (logoFile) uploadedLogo = await uploadCompanyLogo(logoFile);
            const savedSettings = uploadedLogo ? { ...nextSettings, logo: uploadedLogo.publicUrl } : nextSettings;
            await saveCompanySettings(savedSettings, user.id, uploadedLogo?.path);
            change("Configurações atualizadas", (s) => ({ ...s, settings: savedSettings }), false);
            sessionStorage.removeItem(draftKey); setDirty(false); setForm(savedSettings); setLogoFile(null); setLogoPreview(savedSettings.logo);
            notify("Configurações salvas com sucesso.");
          } catch (error) {
            if (uploadedLogo) await removePublicFile(uploadedLogo.path);
            notify(error instanceof Error ? `Não foi possível salvar as configurações: ${error.message}` : "Não foi possível salvar as configurações.");
          } finally { setSaving(false); }
        }}
      >
        <h2>Identidade da loja</h2>
        <div className="form-grid">
          <label>
            Nome comercial
            <input required name="name" value={form.name} onChange={(e) => updateField("name", e.target.value)} />
          </label>
          <label>
            WhatsApp (país + DDD + número)
            <input
              required
              name="whatsapp"
              pattern="[0-9]{10,15}"
              value={form.whatsapp} onChange={(e) => updateField("whatsapp", e.target.value)}
            />
          </label>
          <label>
            Instagram
            <input
              type="text"
              required
              name="instagram"
              value={form.instagram} onChange={(e) => updateField("instagram", e.target.value)}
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
              value={form.lowStock} onChange={(e) => updateField("lowStock", Number(e.target.value))}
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
              try { validateCompanyLogo(f); } catch (error) { notify(error instanceof Error ? error.message : "Arquivo de logo inválido."); return; }
              setLogoFile(f); setLogoPreview(URL.createObjectURL(f)); setDirty(true);
            }}
          />
        </label>
        {logoPreview && (
          <img
            className="logo-preview"
            src={logoPreview}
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
            value={form.address} onChange={(e) => updateField("address", e.target.value)}
            placeholder="A informar pelo gestor"
          />
        </label>
        <label>
          Horários
          <input
            name="hours"
            value={form.hours} onChange={(e) => updateField("hours", e.target.value)}
            placeholder="A informar pelo gestor"
          />
        </label>
        <div className="markdown-editor-field">
          <label htmlFor="company-about">Texto institucional</label>
          <div className="markdown-toolbar" role="toolbar" aria-label="Formatação Markdown">
            <button type="button" title="Negrito" aria-label="Negrito" onClick={() => formatAbout("bold")}><Bold size={16} /></button>
            <button type="button" title="Itálico" aria-label="Itálico" onClick={() => formatAbout("italic")}><Italic size={16} /></button>
            <button type="button" title="Título" aria-label="Título" onClick={() => formatAbout("h2")}><Heading2 size={16} /></button>
            <button type="button" title="Subtítulo" aria-label="Subtítulo" onClick={() => formatAbout("h3")}><Heading3 size={16} /></button>
            <button type="button" title="Lista com marcadores" aria-label="Lista com marcadores" onClick={() => formatAbout("ul")}><List size={16} /></button>
            <button type="button" title="Lista numerada" aria-label="Lista numerada" onClick={() => formatAbout("ol")}><ListOrdered size={16} /></button>
            <button type="button" title="Link" aria-label="Link" onClick={() => formatAbout("link")}><LinkIcon size={16} /></button>
            <span className="markdown-mode-toggle"><button type="button" className={aboutMode === "write" ? "active" : ""} onClick={() => setAboutMode("write")}>Escrever</button><button type="button" className={aboutMode === "preview" ? "active" : ""} onClick={() => setAboutMode("preview")}>Visualizar</button></span>
          </div>
          {aboutMode === "write" ? <textarea id="company-about" ref={aboutRef} name="about" value={form.about} onChange={(e) => updateField("about", e.target.value)} /> : <MarkdownContent source={form.about} className="markdown-preview" />}
        </div>
        <div className="actions">
          <button className="button" disabled={saving || !hasChanges}>{saving ? "Salvando…" : "Salvar configurações"}</button>
          {dirty && <button type="button" className="button outline" onClick={discardDraft}>Descartar alterações</button>}
        </div>
      </form>
      <PaymentSettingsPanel />
    </OwnerOnly>
  );
}
function clonePaymentSettings(payment: PaymentSettings): PaymentSettings {
  return {
    pix: { ...payment.pix },
    cash: { ...payment.cash },
    card: { ...payment.card, rules: payment.card.rules.map((rule) => ({ ...rule })) },
    financing: { ...payment.financing, terms: payment.financing.terms.map((rule) => ({ ...rule })) },
  };
}

function percentValue(value: number | undefined) {
  return value === undefined ? "" : String(value);
}

function numericValue(value: string) {
  if (!value.trim()) return 0;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function centsValue(value: string) {
  return Math.max(0, Math.round(numericValue(value) * 100));
}

function centsInput(value: number | undefined) {
  return value === undefined ? "" : String(value / 100);
}

function paymentMethodIcon(method: PaymentMethod) {
  if (method === "pix") return <Percent size={18} />;
  if (method === "cash") return <Banknote size={18} />;
  if (method === "card") return <CreditCard size={18} />;
  return <Landmark size={18} />;
}

function PaymentCard({
  method,
  title,
  enabled,
  onEnabledChange,
  children,
}: {
  method: PaymentMethod;
  title: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  children: ReactNode;
}) {
  return (
    <article className={`payment-method-card ${enabled ? "is-enabled" : ""}`}>
      <div className="payment-method-heading">
        <div className="payment-method-icon">{paymentMethodIcon(method)}</div>
        <div>
          <h3>{title}</h3>
          <p>{enabled ? "Disponível para simulação" : "Ainda não configurado"}</p>
        </div>
        <label className="switch-control">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => onEnabledChange(event.target.checked)}
          />
          <span className="switch-track" aria-hidden="true"><span /></span>
          <span className="sr-only">{method === "card" ? "Cartão disponível" : `${title} disponível`}</span>
        </label>
      </div>
      <div className="payment-method-body">{children}</div>
    </article>
  );
}

function PaymentSettingsPanel() {
  const { state, change, notify } = useStore();
  const { user, canManagePaymentSettings } = useAuth();
  const [draft, setDraft] = useState(() => clonePaymentSettings(state.settings.payment));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testBikeId, setTestBikeId] = useState(state.bikes.find((bike) => bike.status === "Disponível")?.id ?? "");
  const testBike = state.bikes.find((bike) => bike.id === testBikeId);
  const cardMax = Math.max(...draft.card.rules.map((rule) => rule.installments), 0);
  const financingMax = Math.max(...draft.financing.terms.map((rule) => rule.installments), 0);

  useEffect(() => {
    let active = true;
    void loadPaymentSettings()
      .then((settings) => active && setDraft(clonePaymentSettings(settings)))
      .catch(() => active && notify("Não foi possível carregar as condições comerciais."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [notify]);

  function setEnabled(method: PaymentMethod, enabled: boolean) {
    setDraft((current) => ({ ...current, [method]: { ...current[method], enabled } }));
  }

  function setDiscount(method: "pix" | "cash", discountPercent: number) {
    setDraft((current) => ({
      ...current,
      [method]: { ...current[method], discountPercent, discountCents: 0 },
    }));
  }

  function setCardMax(maximum: number) {
    setDraft((current) => ({
      ...current,
      card: {
        ...current.card,
        rules: Array.from({ length: maximum }, (_, index) => {
          const installments = index + 1;
          const previous = current.card.rules.find((rule) => rule.installments === installments);
          return {
            installments,
            adjustmentPercent: previous?.adjustmentPercent ?? 0,
            adjustmentCents: 0,
          };
        }),
      },
    }));
  }

  function setCardRate(installments: number, adjustmentPercent: number) {
    setDraft((current) => ({
      ...current,
      card: {
        ...current.card,
        rules: current.card.rules.map((rule) => rule.installments === installments ? { ...rule, adjustmentPercent, adjustmentCents: 0 } : rule),
      },
    }));
  }

  function setFinancingMax(maximum: number) {
    setDraft((current) => ({
      ...current,
      financing: {
        ...current.financing,
        terms: Array.from({ length: maximum }, (_, index) => {
          const installments = index + 1;
          const previous = current.financing.terms.find((term) => term.installments === installments);
          return { installments, adjustmentPercent: previous?.adjustmentPercent, adjustmentCents: 0 };
        }),
      },
    }));
  }

  async function save() {
    if (!canManagePaymentSettings || !user) {
      notify("Você não possui permissão para realizar esta ação.");
      return;
    }
    try { validatePaymentSettings(draft); }
    catch (error) { notify(error instanceof Error ? error.message : "Revise as condições informadas."); return; }
    try {
      setSaving(true);
      await savePaymentSettings(draft, user.id);
      change("Condições de pagamento atualizadas", (current) => ({
        ...current,
        settings: { ...current.settings, payment: draft },
      }), false);
      notify("Condições de pagamento salvas com sucesso.");
    } catch (error) {
      notify(error instanceof Error ? `Não foi possível salvar as condições: ${error.message}` : "Não foi possível salvar as condições.");
    } finally { setSaving(false); }
  }

  return (
    <section className="panel payment-settings">
      <div className="payment-settings-heading">
        <div>
          <h2>Condições de pagamento</h2>
          <p>Ative as modalidades e informe somente as condições comerciais vigentes.</p>
        </div>
        <WalletCards size={30} aria-hidden="true" />
      </div>
      {loading ? <p className="field-note" role="status">Carregando condições comerciais…</p> : null}
      <div className="payment-method-grid" aria-busy={loading}>
        <PaymentCard
          method="pix"
          title="Pix"
          enabled={draft.pix.enabled}
          onEnabledChange={(enabled) => setEnabled("pix", enabled)}
        >
          <label>
            Desconto (%)
            <div className="percent-input"><input type="number" min="0" max="100" step="0.01" value={percentValue(draft.pix.discountPercent)} onChange={(event) => setDiscount("pix", numericValue(event.target.value))} placeholder="0,00" /><span>%</span></div>
          </label>
        </PaymentCard>
        <PaymentCard
          method="cash"
          title="Dinheiro"
          enabled={draft.cash.enabled}
          onEnabledChange={(enabled) => setEnabled("cash", enabled)}
        >
          <label>
            Desconto (%)
            <div className="percent-input"><input type="number" min="0" max="100" step="0.01" value={percentValue(draft.cash.discountPercent)} onChange={(event) => setDiscount("cash", numericValue(event.target.value))} placeholder="0,00" /><span>%</span></div>
          </label>
        </PaymentCard>
        <PaymentCard
          method="card"
          title="Cartão de crédito"
          enabled={draft.card.enabled}
          onEnabledChange={(enabled) => setEnabled("card", enabled)}
        >
          <label>
            Máximo de parcelas
            <select value={cardMax || ""} onChange={(event) => setCardMax(Number(event.target.value))}>
              <option value="">Selecione</option>
              {Array.from({ length: 24 }, (_, index) => index + 1).map((number) => <option key={number} value={number}>{number}x</option>)}
            </select>
          </label>
          <details className="payment-rate-details">
            <summary>Configurar acréscimo por parcela <ChevronDown size={17} /></summary>
            {draft.card.rules.length ? <div className="payment-rate-grid">{draft.card.rules.map((rule) => <label key={rule.installments}><span>{rule.installments}x</span><div className="percent-input"><input type="number" min="0" max="100" step="0.01" value={percentValue(rule.adjustmentPercent)} onChange={(event) => setCardRate(rule.installments, numericValue(event.target.value))} aria-label={`Acréscimo para ${rule.installments} parcelas`} /><span>%</span></div></label>)}</div> : <p className="field-note">Escolha o máximo de parcelas para configurar os acréscimos.</p>}
          </details>
        </PaymentCard>
        <PaymentCard
          method="financing"
          title="Financiamento"
          enabled={draft.financing.enabled}
          onEnabledChange={(enabled) => setEnabled("financing", enabled)}
        >
          <div className="form-grid payment-financing-fields">
            <label>
              Taxa de juros mensal
              <div className="percent-input"><input type="number" min="0" max="100" step="0.01" value={percentValue(draft.financing.monthlyRatePercent)} onChange={(event) => setDraft((current) => ({ ...current, financing: { ...current.financing, monthlyRatePercent: numericValue(event.target.value) } }))} placeholder="0,00" /><span>% ao mês</span></div>
            </label>
            <label>
              Máximo de parcelas
              <select value={financingMax || ""} onChange={(event) => setFinancingMax(Number(event.target.value))}>
                <option value="">Selecione</option>
                {Array.from({ length: 48 }, (_, index) => index + 1).map((number) => <option key={number} value={number}>{number} parcelas</option>)}
              </select>
            </label>
            <label>
              Entrada mínima (R$)
              <input type="number" min="0" step="0.01" value={centsInput(draft.financing.minEntryCents)} onChange={(event) => setDraft((current) => ({ ...current, financing: { ...current.financing, minEntryCents: centsValue(event.target.value) } }))} placeholder="0,00" />
            </label>
          </div>
          <p className="field-note">As condições ficam disponíveis para o simulador depois de salvar. A persistência definitiva será integrada ao backend posteriormente.</p>
        </PaymentCard>
      </div>
      <div className="payment-test-area">
        <div className="payment-test-heading">
          <div><h3>Testar condições</h3><p>Confira o resultado com os valores preenchidos acima antes de salvar.</p></div>
          <label>
            Motocicleta
            <select value={testBikeId} onChange={(event) => setTestBikeId(event.target.value)}>
              {state.bikes.filter((bike) => bike.status === "Disponível").map((bike) => <option value={bike.id} key={bike.id}>{bike.brand} {bike.model} · {money(bike.price)}</option>)}
            </select>
          </label>
        </div>
        {testBike ? <SimulationPanel bike={testBike} internal paymentSettings={draft} /> : <Empty title="Nenhuma motocicleta disponível">Cadastre uma unidade disponível para testar as condições.</Empty>}
      </div>
      <div className="actions payment-settings-actions">
        <button className="button" type="button" onClick={() => void save()} disabled={loading || saving || !canManagePaymentSettings}>{saving ? "Salvando…" : "Salvar condições"}</button>
        <span className="caption">{canManagePaymentSettings ? "Acesso autorizado para esta operação." : "Somente gestores ou usuários autorizados podem alterar."}</span>
      </div>
    </section>
  );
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
