import { z } from "zod";
export type Status =
  | "Disponível"
  | "Em negociação"
  | "Reservado"
  | "Vendido"
  | "Indisponível"
  | "Arquivado";
export interface Bike {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  manufacture: number;
  km: number;
  color: string;
  cc: number;
  fuel: string;
  condition: "Nova" | "Usada";
  price: number;
  cost: number;
  status: Status;
  featured: boolean;
  isOffer: boolean;
  description: string;
  features: string;
  photos: string[];
  imageVariants?: { thumbnail: string; card: string; product: string }[];
  imageRecords?: { id: string; storagePath: string; sortOrder: number; isPrimary: boolean }[];
  created: string;
}
export interface Deal {
  id: string;
  bikeId: string;
  customer: string;
  seller: string;
  source: "Site" | "Balcão";
  stage: string;
  proposal: number;
  notes: string;
  created: string;
}
export interface Sale {
  id: string;
  bikeId: string;
  customer: string;
  seller: string;
  source: string;
  method: string;
  amount: number;
  confirmed: boolean;
  status: "Concluída" | "Cancelada";
  date: string;
  tradeId?: string;
  tradeValue: number;
  reason?: string;
  sellerId?: string;
  customerId?: string;
  /** Populated only after the coordinated Supabase snapshot migration. */
  costSnapshotCents?: number | null;
}
export interface Member {
  id: string;
  name: string;
  email: string;
  role: "owner" | "seller";
  active: boolean;
}
export interface Audit {
  id: string;
  date: string;
  actor: string;
  action: string;
}
export interface Acquisition {
  id: string;
  bikeId: string;
  cost: number;
  origin: string;
  date: string;
}
export interface Settings {
  name: string;
  whatsapp: string;
  instagram: string;
  address: string;
  hours: string;
  about: string;
  logo: string;
  lowStock: number;
  payment: PaymentSettings;
}
export type PaymentMethod = "pix" | "cash" | "card" | "financing";
export interface PaymentRule {
  enabled: boolean;
  discountPercent?: number;
  discountCents?: number;
  note?: string;
}
export interface InstallmentRule {
  installments: number;
  adjustmentPercent?: number;
  adjustmentCents: number;
}
export interface CardSettings extends PaymentRule {
  minEntryCents?: number;
  maxEntryCents?: number;
  rules: InstallmentRule[];
}
export interface FinancingSettings extends PaymentRule {
  minEntryCents?: number;
  maxEntryCents?: number;
  monthlyRatePercent?: number;
  terms: InstallmentRule[];
}
export interface PaymentSettings {
  pix: PaymentRule;
  cash: PaymentRule;
  card: CardSettings;
  financing: FinancingSettings;
}
export interface CommercialSimulation {
  id: string;
  bikeId: string;
  actor: string;
  role: "owner" | "seller";
  method: PaymentMethod;
  entryCents: number;
  installments?: number;
  result: SimulationResult;
  settingsSnapshot?: PaymentSettings;
  createdAt: string;
}
export interface SimulationResult {
  priceCents: number;
  entryCents: number;
  financedCents: number;
  installmentCents?: number;
  finalInstallmentCents?: number;
  installments?: number;
  totalCents: number;
  discountCents: number;
  note?: string;
  available: boolean;
}
export interface State {
  bikes: Bike[];
  deals: Deal[];
  sales: Sale[];
  members: Member[];
  audit: Audit[];
  acquisitions: Acquisition[];
  settings: Settings;
  simulations: CommercialSimulation[];
}
export const money = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    v,
  );
export const day = (d: string) =>
  new Date(d.includes("T") ? d : d + "T12:00:00").toLocaleDateString("pt-BR");
export const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Fortaleza" });
export const uid = () => crypto.randomUUID();
export const slug = (b: Bike) =>
  `${b.brand}-${b.model}-${b.id}`.toLowerCase().replace(/\s+/g, "-");
export const available = (b: Bike) => b.status === "Disponível";
export const bikeSchema = z
  .object({
    brand: z.string().trim().min(1, "Informe a marca"),
    model: z.string().trim().min(1, "Informe o modelo"),
    version: z.string(),
    year: z.coerce
      .number()
      .int()
      .min(1950)
      .max(new Date().getFullYear() + 2),
    manufacture: z.coerce.number().int().min(1950),
    km: z.coerce.number().min(0),
    color: z.string().min(1),
    cc: z.coerce.number().min(1),
    fuel: z.string(),
    condition: z.enum(["Nova", "Usada"]),
    price: z.coerce.number().positive("Informe um preço válido"),
    cost: z.coerce.number().nonnegative(),
    description: z.string(),
    features: z.string(),
  })
  .refine((x) => x.manufacture <= x.year, {
    message: "Fabricação não pode superar o ano-modelo",
    path: ["manufacture"],
  });
export function metrics(sales: Sale[]) {
  const valid = sales.filter((s) => s.confirmed && s.status === "Concluída");
  const revenue = valid.reduce((v, s) => v + s.amount, 0);
  return {
    revenue,
    count: valid.length,
    ticket: valid.length ? revenue / valid.length : 0,
  };
}

export function grossProfitMetrics(sales: Sale[]) {
  const valid = sales.filter((s) => s.confirmed && s.status === "Concluída");
  const priced = valid.filter((s) => Number.isInteger(s.costSnapshotCents) && (s.costSnapshotCents ?? 0) >= 0);
  const grossProfit = priced.length ? priced.reduce((v, s) => v + (Math.round(s.amount * 100) - (s.costSnapshotCents ?? 0)) / 100, 0) : null;
  const revenue = valid.reduce((v, s) => v + s.amount, 0);
  return { grossProfit, grossMargin: grossProfit !== null && revenue > 0 ? (grossProfit / revenue) * 100 : null };
}

export function grossProfitCents(sale: Sale) {
  if (!sale.confirmed || sale.status !== "Concluída" || !Number.isInteger(sale.costSnapshotCents) || (sale.costSnapshotCents ?? 0) < 0) return null;
  return Math.round(sale.amount * 100) - (sale.costSnapshotCents ?? 0);
}

export function grossMarginPercent(sale: Sale) {
  const profit = grossProfitCents(sale);
  const amount = Math.round(sale.amount * 100);
  return profit === null || amount <= 0 ? null : (profit / amount) * 100;
}
export function completeSale(state: State, sale: Sale, trade?: Bike): State {
  const b = state.bikes.find((b) => b.id === sale.bikeId);
  if (!b || !["Disponível", "Em negociação", "Reservado"].includes(b.status))
    throw new Error("Veículo indisponível para venda.");
  if (state.sales.some((s) => s.id === sale.id))
    throw new Error("Operação já registrada.");
  if (sale.amount <= 0 || !sale.customer.trim())
    throw new Error("Informe cliente e valor válido.");
  if (
    sale.tradeValue < 0 ||
    sale.tradeValue > sale.amount ||
    !!sale.tradeId !== !!trade
  )
    throw new Error("Revise os valores e o veículo da troca.");
  return {
    ...state,
    bikes: [
      ...state.bikes.map((x) =>
        x.id === b.id ? { ...x, status: "Vendido" as Status } : x,
      ),
      ...(trade ? [trade] : []),
    ],
    sales: [sale, ...state.sales],
    deals: state.deals.map((d) =>
      d.bikeId === b.id && d.stage !== "Cancelada"
        ? { ...d, stage: "Concluída" }
        : d,
    ),
    acquisitions: trade
      ? [
          {
            id: uid(),
            bikeId: trade.id,
            cost: sale.tradeValue,
            origin: `Troca ${sale.id}`,
            date: sale.date,
          },
          ...state.acquisitions,
        ]
      : state.acquisitions,
  };
}
export function reverseSale(state: State, id: string, reason: string): State {
  const s = state.sales.find((s) => s.id === id);
  if (!s || s.status === "Cancelada")
    throw new Error("Venda já cancelada ou inexistente.");
  if (reason.trim().length < 5)
    throw new Error("Informe o motivo com pelo menos 5 caracteres.");
  if (
    s.tradeId &&
    !["Disponível", "Indisponível"].includes(state.bikes.find((b) => b.id === s.tradeId)?.status || "")
  )
    throw new Error(
      "A moto recebida na troca já foi movimentada. Revisão manual necessária.",
    );
  return {
    ...state,
    sales: state.sales.map((x) =>
      x.id === id ? { ...x, status: "Cancelada", reason } : x,
    ),
    bikes: state.bikes.map((b) =>
      b.id === s.bikeId
        ? { ...b, status: "Disponível" }
        : b.id === s.tradeId
          ? { ...b, status: "Arquivado" }
          : b,
    ),
  };
}
export function reportSales(
  s: Sale[],
  f: {
    start: string;
    end: string;
    seller: string;
    source: string;
    method: string;
    status: string;
  },
) {
  return s.filter(
    (s) =>
      s.date.slice(0, 10) >= f.start &&
      s.date.slice(0, 10) <= f.end &&
      (!f.seller || s.seller === f.seller) &&
      (!f.source || s.source === f.source) &&
      (!f.method || s.method === f.method) &&
      (!f.status || s.status === f.status),
  );
}
export const OFFICIAL_WHATSAPP_NUMBER = "5588981518594";

export function whatsapp(message: string) {
  return `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function tradeEvaluationMessage(values: {
  model: string;
  year: string;
  km: string;
  description: string;
}) {
  const kilometers = Number(values.km).toLocaleString("pt-BR");
  return [
    "🏍️ *MOREIRA MOTOS*",
    "🔄 *SOLICITAÇÃO DE AVALIAÇÃO PARA TROCA*",
    "",
    "Olá! Gostaria de solicitar uma avaliação para troca da minha motocicleta.",
    "",
    "━━━━━━━━━━━━━━━━━━━━",
    "📋 *DADOS DA MOTOCICLETA*",
    `🏍️ *Modelo:* ${values.model}`,
    `📅 *Ano:* ${values.year}`,
    `🛣️ *Quilometragem:* ${kilometers} km`,
    "",
    "━━━━━━━━━━━━━━━━━━━━",
    "📝 *DESCRIÇÃO E CONSERVAÇÃO*",
    values.description || "Não informado.",
    "",
    "A equipe Moreira Motos entrará em contato para avaliar sua moto e orientar sobre as possibilidades de troca.",
    "",
    "*Moreira Motos — Nosso sucesso é acelerar o seu sonho.*",
  ].join("\n");
}
