import type {
  Bike,
  PaymentMethod,
  PaymentSettings,
  PaymentRule,
  SimulationResult,
} from "./domain";

export const methodLabels: Record<PaymentMethod, string> = {
  pix: "Pix",
  cash: "Dinheiro",
  card: "Cartão de crédito",
  financing: "Financiamento",
};

export class SimulationUnavailable extends Error {}

const cents = (value: number) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("Informe valores monetários válidos.");
  }
  return value;
};

const baseResult = (priceCents: number, entryCents = 0): SimulationResult => ({
  priceCents,
  entryCents,
  financedCents: priceCents - entryCents,
  totalCents: priceCents,
  discountCents: 0,
  available: false,
});

function simpleResult(priceCents: number, rule: PaymentRule): SimulationResult {
  if (!rule.enabled) throw new SimulationUnavailable("Esta modalidade ainda não está disponível para simulação.");
  const discountCents = cents(rule.discountCents ?? 0);
  if (discountCents > priceCents) throw new Error("O desconto não pode superar o preço.");
  return { ...baseResult(priceCents), totalCents: priceCents - discountCents, discountCents, note: rule.note, available: true };
}

function installmentResult(priceCents: number, entry: number, installments: number, rule: { enabled: boolean; rules: { installments: number; adjustmentCents: number }[]; minEntryCents?: number; maxEntryCents?: number; discountCents?: number; note?: string }): SimulationResult {
  const entryCents = cents(entry);
  if (entryCents > priceCents) throw new Error("A entrada não pode superar o preço do veículo.");
  if (!Number.isInteger(installments) || installments < 1) throw new Error("Selecione uma quantidade válida de parcelas.");
  if (!rule.enabled) throw new SimulationUnavailable("Esta modalidade ainda não está disponível para simulação.");
  const selected = rule.rules.find((item) => item.installments === installments);
  if (!selected) throw new SimulationUnavailable("Este prazo ainda não está disponível para simulação.");
  if (rule.minEntryCents !== undefined && entryCents < rule.minEntryCents) throw new Error("A entrada está abaixo do mínimo configurado.");
  if (rule.maxEntryCents !== undefined && entryCents > rule.maxEntryCents) throw new Error("A entrada está acima do máximo configurado.");
  const adjustmentCents = cents(selected.adjustmentCents);
  const discountCents = cents(rule.discountCents ?? 0);
  const financedCents = priceCents - entryCents;
  const totalCents = financedCents + adjustmentCents - discountCents;
  if (totalCents < 0) throw new Error("A configuração comercial produz um total inválido.");
  return { priceCents, entryCents, financedCents, installments, installmentCents: Math.round(totalCents / installments), totalCents, discountCents, note: rule.note, available: true };
}

export function simulate(priceCents: number, method: PaymentMethod, settings: PaymentSettings, entryCents = 0, installments = 0): SimulationResult {
  const price = cents(priceCents);
  if (!settings?.[method]) throw new SimulationUnavailable("Esta modalidade ainda não está disponível para simulação.");
  if (method === "pix") return simpleResult(price, settings.pix);
  if (method === "cash") return simpleResult(price, settings.cash);
  if (method === "card") return installmentResult(price, entryCents, installments, settings.card);
  return installmentResult(price, entryCents, installments, { ...settings.financing, rules: settings.financing.terms });
}

export function bikeSimulationPrice(bike: Bike, promotionalPrice: number) {
  const price = promotionalPrice > 0 ? promotionalPrice : bike.price;
  return Math.round(price * 100);
}

export function validatePaymentSettings(settings: PaymentSettings) {
  for (const group of [settings.card, { ...settings.financing, rules: settings.financing.terms }]) {
    if (group.minEntryCents !== undefined && group.minEntryCents < 0) throw new Error("A entrada mínima não pode ser negativa.");
    if (group.maxEntryCents !== undefined && group.maxEntryCents < 0) throw new Error("A entrada máxima não pode ser negativa.");
    if (group.minEntryCents !== undefined && group.maxEntryCents !== undefined && group.minEntryCents > group.maxEntryCents) throw new Error("A faixa de entrada está inconsistente.");
    const seen = new Set<number>();
    for (const rule of group.rules) {
      if (!Number.isInteger(rule.installments) || rule.installments < 1 || rule.installments > 120) throw new Error("A quantidade de parcelas deve estar entre 1 e 120.");
      if (seen.has(rule.installments)) throw new Error("Existem parcelas duplicadas.");
      if (rule.adjustmentCents < 0) throw new Error("O ajuste por parcela não pode ser negativo.");
      seen.add(rule.installments);
    }
  }
  return settings;
}
