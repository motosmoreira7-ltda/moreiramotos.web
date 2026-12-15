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

const optionalCents = (value: number | undefined, label: string) => {
  if (value !== undefined) {
    if (value < 0) throw new Error(`${label} não pode ser negativo.`);
    try {
      cents(value);
    } catch {
      throw new Error(`${label} deve ser um valor inteiro em centavos e não negativo.`);
    }
  }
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
  if (discountCents > priceCents) throw new Error("O desconto não pode superar o preço.");
  const financedCents = priceCents - entryCents;
  const financedTotalCents = financedCents + adjustmentCents - discountCents;
  if (financedTotalCents < 0) throw new Error("A configuração comercial produz um total inválido.");
  // A última parcela absorve o resto para que entrada + parcelas seja exatamente o total.
  const installmentCents = Math.ceil(financedTotalCents / installments);
  const finalInstallmentCents = financedTotalCents - installmentCents * (installments - 1);
  return { priceCents, entryCents, financedCents, installments, installmentCents, finalInstallmentCents, totalCents: entryCents + financedTotalCents, discountCents, note: rule.note, available: true };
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
  if (!settings || typeof settings !== "object") throw new Error("Informe uma configuração de pagamento válida.");
  const validateBase = (group: PaymentRule, label: string) => {
    if (typeof group.enabled !== "boolean") throw new Error(`Defina se ${label} está ativa.`);
    optionalCents(group.discountCents, `O desconto de ${label}`);
    if (group.note !== undefined && typeof group.note !== "string") throw new Error(`A observação de ${label} é inválida.`);
  };
  validateBase(settings.pix, "Pix");
  validateBase(settings.cash, "Dinheiro");
  for (const [label, group, rules] of [
    ["o cartão", settings.card, settings.card?.rules],
    ["o financiamento", settings.financing, settings.financing?.terms],
  ] as const) {
    validateBase(group, label);
    if (!Array.isArray(rules)) throw new Error(`Configure as parcelas de ${label}.`);
    optionalCents(group.minEntryCents, `A entrada mínima de ${label}`);
    optionalCents(group.maxEntryCents, `A entrada máxima de ${label}`);
    if (group.minEntryCents !== undefined && group.maxEntryCents !== undefined && group.minEntryCents > group.maxEntryCents) throw new Error("A faixa de entrada está inconsistente.");
    if (group.enabled && rules.length === 0) throw new Error(`Informe ao menos uma parcela para ${label}.`);
    const seen = new Set<number>();
    for (const rule of rules) {
      if (!Number.isInteger(rule.installments) || rule.installments < 1 || rule.installments > 120) throw new Error("A quantidade de parcelas deve estar entre 1 e 120.");
      if (seen.has(rule.installments)) throw new Error("Existem parcelas duplicadas.");
      optionalCents(rule.adjustmentCents, "O ajuste da parcela");
      seen.add(rule.installments);
    }
  }
  return settings;
}
