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
  it("calcula cartão e mantém entrada fora do saldo", () => {
    const result = simulate(1800000, "card", configured(), 300000, 12);
    expect(result.financedCents).toBe(1500000);
    expect(result.totalCents).toBe(1620000);
    expect(result.installmentCents).toBe(135000);
  });
  it("valida entrada e prazo configurados", () => {
    expect(() => simulate(1800000, "financing", configured(), 50000, 12)).toThrow("abaixo do mínimo");
    expect(() => simulate(1800000, "card", configured(), 0, 6)).toThrow(SimulationUnavailable);
  });
  it("rejeita regras duplicadas ou negativas", () => {
    expect(() => validatePaymentSettings({ ...configured(), card: { ...configured().card, rules: [{ installments: 1, adjustmentCents: 0 }, { installments: 1, adjustmentCents: 10 }] } })).toThrow("duplicadas");
    expect(() => validatePaymentSettings({ ...configured(), financing: { ...configured().financing, terms: [{ installments: 12, adjustmentCents: -1 }] } })).toThrow("não pode ser negativo");
  });
});
