import { useState } from "react";
import { Calculator, Clipboard, MessageCircle, X } from "lucide-react";
import { useStore } from "./store";
import { BikePhoto, Empty } from "./ui";
import { bikeSimulationPrice, methodLabels, simulate, SimulationUnavailable } from "./simulation";
import { money, promotionalPrice, uid, type Bike, type PaymentMethod, type SimulationResult } from "./domain";

function resultText(bike: Bike, method: PaymentMethod, result: SimulationResult, settings: ReturnType<typeof useStore>["state"]["settings"]) {
  const lines = ["MOREIRA MOTOS", `${bike.brand} ${bike.model} (${bike.year})`, "", `Valor do veículo: ${money(result.priceCents / 100)}`, `Forma de pagamento: ${methodLabels[method]}`];
  if (result.entryCents > 0) lines.push(`Entrada: ${money(result.entryCents / 100)}`);
  if (result.installmentCents && result.installments) lines.push(`Condição: ${result.installments}x de ${money(result.installmentCents / 100)}`);
  lines.push(`Valor total estimado: ${money(result.totalCents / 100)}`, "", "*Valores sujeitos às condições comerciais vigentes e, quando aplicável, análise e aprovação de crédito.", `Contato: ${settings.whatsapp}`, `Instagram: @moreira_motos7`);
  return lines.join("\n");
}

export function SimulationPanel({ bike, onClose, internal = false }: { bike: Bike; onClose?: () => void; internal?: boolean }) {
  const { state, role, change, notify } = useStore();
  const [method, setMethod] = useState<PaymentMethod>("pix");
  const [entry, setEntry] = useState(0);
  const [installments, setInstallments] = useState(0);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const price = promotionalPrice(bike, state.promotions);
  const configuration = state.settings.payment[method];
  const rules = method === "card" ? state.settings.payment.card.rules : method === "financing" ? state.settings.payment.financing.terms : [];
  const calculate = () => {
    setError(""); setCopied(false);
    try {
      const next = simulate(bikeSimulationPrice(bike, price), method, state.settings.payment, Math.round(entry * 100), installments);
      setResult(next);
      if (internal) change("Simulação comercial realizada", (current) => ({ ...current, simulations: [{ id: uid(), bikeId: bike.id, actor: role === "owner" ? "Gestor exemplo" : "Vendedor exemplo", role, method, entryCents: Math.round(entry * 100), installments: next.installments, result: next, createdAt: new Date().toISOString() }, ...current.simulations] }));
    } catch (cause) { setResult(null); setError(cause instanceof SimulationUnavailable ? cause.message : (cause as Error).message); }
  };
  const proposal = result ? resultText(bike, method, result, state.settings) : "";
  const copy = async () => { try { await navigator.clipboard.writeText(proposal); setCopied(true); notify("Proposta copiada para a área de transferência."); } catch { setError("Não foi possível copiar automaticamente. Selecione o texto da proposta para copiar."); } };
  const target = result ? `Olá! Gostaria de falar sobre a simulação da ${bike.brand} ${bike.model}.\n\n${proposal}\n\n${window.location.origin}/motos/${bike.brand}-${bike.model}-${bike.id}` : "";
  return <div className={internal ? "simulation-page" : "simulation-overlay"} role={internal ? undefined : "dialog"} aria-modal={internal ? undefined : true} aria-labelledby="simulation-title">
    <div className="simulation-card">
      {!internal && <button className="simulation-close" onClick={onClose} aria-label="Fechar simulação"><X/></button>}
      {internal && <div className="simulation-kicker"><Calculator size={16}/> SIMULADOR COMERCIAL</div>}
      <div className="simulation-head"><div className="simulation-bike-photo"><BikePhoto bike={bike}/></div><div><span className="muted">{bike.brand} · {bike.year}</span><h2 id="simulation-title">{bike.model}</h2><strong>{money(price)}</strong><small>Valor utilizado na simulação</small></div></div>
      <div className="simulation-form"><label>Forma de pagamento<select value={method} onChange={(event) => { setMethod(event.target.value as PaymentMethod); setResult(null); setError(""); }}><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="card">Cartão de crédito</option><option value="financing">Financiamento</option></select></label>
        {!configuration.enabled && <div className="simulation-unavailable">Esta modalidade ainda não está disponível para simulação. O gestor precisa cadastrar as condições comerciais vigentes.</div>}
        {(method === "card" || method === "financing") && configuration.enabled && <><label>Entrada (R$)<input type="number" min="0" step="0.01" value={entry || ""} onChange={(event) => setEntry(Number(event.target.value) || 0)} placeholder="0,00"/></label><label>Quantidade de parcelas<select value={installments || ""} onChange={(event) => setInstallments(Number(event.target.value))}><option value="">Selecione um prazo</option>{rules.map((rule) => <option key={rule.installments} value={rule.installments}>{rule.installments}x</option>)}</select></label></>}
        {error && <p className="simulation-error" role="alert">{error}</p>}
        <button className="button full" onClick={calculate} disabled={!configuration.enabled}>{result ? "Atualizar simulação" : "Calcular condições"}</button>
      </div>
      {result && <div className="simulation-result"><div className="result-row"><span>Valor do veículo</span><strong>{money(result.priceCents / 100)}</strong></div>{result.entryCents > 0 && <div className="result-row"><span>Entrada</span><strong>{money(result.entryCents / 100)}</strong></div>}{result.installmentCents && <div className="result-row highlight"><span>{result.installments}x de</span><strong>{money(result.installmentCents / 100)}</strong></div>}<div className="result-row total"><span>Total estimado</span><strong>{money(result.totalCents / 100)}</strong></div>{result.discountCents > 0 && <p className="simulation-saving">Economia configurada: {money(result.discountCents / 100)}</p>}{result.note && <p className="caption">{result.note}</p>}{(method === "financing") && <p className="caption">Simulação estimativa. Condições sujeitas à análise de crédito, aprovação da instituição financeira e condições vigentes no momento da contratação.</p>}<div className="simulation-actions">{internal && <button className="button outline" onClick={copy}><Clipboard size={17}/>{copied ? "Copiada" : "Copiar proposta"}</button>}<a className="button" href={whatsappLink(state.settings.whatsapp, target)} target="_blank" rel="noreferrer"><MessageCircle size={17}/> {internal ? "Enviar pelo WhatsApp" : "Falar com a Moreira Motos"}</a></div></div>}
      {!internal && <p className="caption">A simulação é informativa e não representa proposta, aprovação de crédito ou venda concluída.</p>}
    </div>
  </div>;
}
function whatsappLink(number: string, message: string) { return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`; }

export function InternalSimulator() {
  const { state } = useStore();
  const [bikeId, setBikeId] = useState(state.bikes.find((bike) => bike.status === "Disponível")?.id ?? "");
  const bike = state.bikes.find((item) => item.id === bikeId);
  return <div><div className="page-title"><div><h1>Simulador comercial</h1><p>Use as condições cadastradas pelo gestor para preparar uma proposta. Simulações não alteram estoque ou faturamento.</p></div></div><div className="panel simulator-select"><label>Motocicleta<select value={bikeId} onChange={(event) => setBikeId(event.target.value)}>{state.bikes.filter((item) => item.status === "Disponível").map((item) => <option value={item.id} key={item.id}>{item.brand} {item.model} · {money(promotionalPrice(item, state.promotions))}</option>)}</select></label></div>{bike ? <SimulationPanel bike={bike} internal/> : <Empty title="Nenhuma motocicleta disponível">Cadastre uma unidade disponível para iniciar uma simulação.</Empty>}<section className="panel"><h2>Histórico desta sessão</h2>{state.simulations.length ? <div className="table-wrap"><table><thead><tr><th>Quando</th><th>Veículo</th><th>Responsável</th><th>Modalidade</th><th>Total estimado</th></tr></thead><tbody>{state.simulations.slice(0, 20).map((simulation) => <tr key={simulation.id}><td>{new Date(simulation.createdAt).toLocaleString("pt-BR")}</td><td>{state.bikes.find((item) => item.id === simulation.bikeId)?.model}</td><td>{simulation.actor}</td><td>{methodLabels[simulation.method]}</td><td>{money(simulation.result.totalCents / 100)}</td></tr>)}</tbody></table></div> : <p>Nenhuma simulação interna registrada nesta sessão.</p>}</section></div>;
}
