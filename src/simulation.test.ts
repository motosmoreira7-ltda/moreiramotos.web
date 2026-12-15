import { describe, expect, it } from "vitest";
import { initialState } from "./demo";
import { simulate, SimulationUnavailable, validatePaymentSettings } from "./simulation";

const configured = () => ({
  ...initialState().settings.payment,
  pix: { enabled: true, discountCents: 100000, note: "Condição configurada" },
  cash: { enabled: true, discountCents: 0 },
  card: { enabled: true, minEntryCents: 0, rules: [{ installments: 1, adjustmentCents: 0 }, { installments: 12, adjustmentCents: 120000 }] },
  financing: { enabled: true, minEntryCents: 100000, terms: [{ installments: 12, adjustmentCents: 240000 }] },
});

describe("motor de simulação comercial", () => {
  it("não inventa condições quando a modalidade não está configurada", () => {
    expect(() => simulate(1800000, "pix", initialState().settings.payment)).toThrow(SimulationUnavailable);
  });
  it("calcula Pix com desconto explicitamente configurado em centavos", () => {
    const result = simulate(1800000, "pix", configured());
    expect(result.totalCents).toBe(1700000);
    expect(result.discountCents).toBe(100000);
    expect(result.available).toBe(true);
  });
  it("calcula desconto percentual configurado na interface", () => {
    const settings = { ...configured(), pix: { enabled: true, discountPercent: 2, discountCents: 0 } };
    const result = simulate(1790000, "pix", settings);
    expect(result.discountCents).toBe(35800);
    expect(result.totalCents).toBe(1754200);
  });
  it("calcula cartão e mantém entrada fora do saldo", () => {
    const result = simulate(1800000, "card", configured(), 300000, 12);
    expect(result.financedCents).toBe(1500000);
    expect(result.totalCents).toBe(1920000);
    expect(result.installmentCents).toBe(135000);
    expect(result.finalInstallmentCents).toBe(135000);
  });
  it("absorve o arredondamento na última parcela", () => {
    const settings = {
      ...configured(),
      card: { ...configured().card, rules: [{ installments: 12, adjustmentCents: 0 }] },
    };
    const result = simulate(10001, "card", settings, 0, 12);
    expect(result.installmentCents).toBe(834);
    expect(result.finalInstallmentCents).toBe(827);
    expect(result.installmentCents! * 11 + result.finalInstallmentCents!).toBe(result.totalCents);
  });
  it("valida entrada e prazo configurados", () => {
    expect(() => simulate(1800000, "financing", configured(), 50000, 12)).toThrow("abaixo do mínimo");
    expect(() => simulate(1800000, "card", configured(), 0, 6)).toThrow(SimulationUnavailable);
  });
  it("usa a taxa mensal configurada no financiamento", () => {
    const settings = {
      ...configured(),
      financing: {
        ...configured().financing,
        monthlyRatePercent: 2,
        terms: [{ installments: 12, adjustmentCents: 0 }],
      },
    };
    const result = simulate(1800000, "financing", settings, 300000, 12);
    expect(result.installmentCents).toBeGreaterThan(0);
    expect(result.totalCents).toBe(result.entryCents + result.installmentCents! * 12);
  });
  it("rejeita regras duplicadas ou negativas", () => {
    expect(() => validatePaymentSettings({ ...configured(), card: { ...configured().card, rules: [{ installments: 1, adjustmentCents: 0 }, { installments: 1, adjustmentCents: 10 }] } })).toThrow("duplicadas");
    expect(() => validatePaymentSettings({ ...configured(), financing: { ...configured().financing, terms: [{ installments: 12, adjustmentCents: -1 }] } })).toThrow("não pode ser negativo");
    expect(() => validatePaymentSettings({ ...configured(), card: { ...configured().card, enabled: true, rules: [] } })).toThrow("ao menos uma parcela");
  });
});
