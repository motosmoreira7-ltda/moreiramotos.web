import { describe, it, expect } from "vitest";
import { initialState, emptyBike } from "./demo";
import {
  available,
  bikeSchema,
  completeSale,
  reverseSale,
  metrics,
  grossMarginPercent,
  grossProfitCents,
  grossProfitMetrics,
  reportSales,
  whatsapp,
  OFFICIAL_WHATSAPP_NUMBER,
  tradeEvaluationMessage,
  type Sale,
} from "./domain";
const sale: Sale = {
  id: "sale-test",
  bikeId: "demo-1",
  customer: "Cliente teste",
  seller: "Vendedor exemplo",
  source: "Site",
  method: "Pix",
  amount: 18000,
  confirmed: true,
  status: "Concluída",
  date: "2026-12-15",
  tradeValue: 0,
};
describe("Regras comerciais de revisão", () => {
  it("calcula lucro bruto e margem a partir do custo snapshot", () => {
    const priced = { ...sale, amount: 30000, costSnapshotCents: 2200000 };
    expect(grossProfitCents(priced)).toBe(800000);
    expect(grossMarginPercent(priced)).toBeCloseTo(26.6667, 3);
    expect(metrics([priced]).revenue).toBe(30000);
  });
  it("não inventa lucro quando não existe snapshot ou quando a venda foi cancelada", () => {
    expect(grossProfitCents(sale)).toBeNull();
    expect(grossProfitMetrics([{ ...sale, status: "Cancelada", costSnapshotCents: 100000 }]).grossProfit).toBeNull();
  });
  it("centraliza o número oficial e preserva mensagens codificadas", () => {
    expect(OFFICIAL_WHATSAPP_NUMBER).toBe("5588981518594");
    expect(whatsapp("Olá, Moreira Motos!\nTenho interesse.")).toBe(
      "https://wa.me/5588981518594?text=Ol%C3%A1%2C%20Moreira%20Motos!%0ATenho%20interesse.",
    );
  });
  it("monta a mensagem profissional de avaliação de troca", () => {
    const description = "Único dono; revisão feita em 2025 & acessórios inclusos.";
    const message = tradeEvaluationMessage({ model: "Honda CG 160 Fan", year: "2024", km: "12345", description });
    expect(message).toContain("🏍️ *MOREIRA MOTOS*");
    expect(message).toContain("🔄 *SOLICITAÇÃO DE AVALIAÇÃO PARA TROCA*");
    expect(message).toContain("🛣️ *Quilometragem:* 12.345 km");
    expect(message).toContain(description);
    expect(message).not.toContain("A equipe Moreira Motos entrará em contato");
    expect(message).not.toContain("Nosso sucesso é acelerar o seu sonho");
    expect(decodeURIComponent(whatsapp(message))).toContain(description);
  });
  it("não duplica a unidade da quilometragem e preserva quebras da descrição", () => {
    const message = tradeEvaluationMessage({ model: "Biz 125", year: "2025", km: "12000 km", description: "Primeira linha.\nSegunda linha & revisão feita." });
    expect(message).toContain("🛣️ *Quilometragem:* 12.000 km");
    expect(message).not.toContain("12.000 km km");
    expect(message).toContain("Primeira linha.\nSegunda linha & revisão feita.");
    expect(message.endsWith("Segunda linha & revisão feita.")).toBe(true);
  });
  it("publica apenas unidades disponíveis", () => {
    const b = initialState().bikes[0];
    expect(available(b)).toBe(true);
    for (const status of [
      "Vendido",
      "Indisponível",
      "Arquivado",
      "Reservado",
      "Em negociação",
    ] as const)
      expect(available({ ...b, status })).toBe(false);
  });
  it("valida cadastro e anos coerentes", () => {
    expect(
      bikeSchema.safeParse({
        ...emptyBike,
        brand: "Honda",
        model: "Teste",
        color: "Preta",
        price: 10000,
      }).success,
    ).toBe(true);
    expect(
      bikeSchema.safeParse({ ...emptyBike, manufacture: 2026, year: 2020 })
        .success,
    ).toBe(false);
  });
  it("conclui venda e remove unidade do catálogo", () => {
    const next = completeSale(initialState(), sale);
    expect(next.sales).toHaveLength(1);
    expect(next.bikes.find((b) => b.id === sale.bikeId)?.status).toBe(
      "Vendido",
    );
    expect(metrics(next.sales).revenue).toBe(18000);
  });
  it("impede venda duplicada e venda de veículo indisponível", () => {
    const next = completeSale(initialState(), sale);
    expect(() => completeSale(next, sale)).toThrow();
    expect(() => completeSale(next, { ...sale, id: "another" })).toThrow();
  });
  it("não conta proposta nem recebimento pendente como faturamento", () => {
    expect(metrics(initialState().sales)).toEqual({
      revenue: 0,
      count: 0,
      ticket: 0,
    });
    expect(metrics([{ ...sale, confirmed: false }]).revenue).toBe(0);
  });
  it("calcula ticket apenas sobre confirmações válidas", () => {
    expect(
      metrics([
        sale,
        { ...sale, id: "2", amount: 22000 },
        { ...sale, id: "3", status: "Cancelada" },
      ]),
    ).toEqual({ revenue: 40000, count: 2, ticket: 20000 });
  });
  it("reverte com motivo e preserva venda histórica", () => {
    const next = reverseSale(
      completeSale(initialState(), sale),
      sale.id,
      "Desistência",
    );
    expect(next.sales[0].status).toBe("Cancelada");
    expect(next.bikes[0].status).toBe("Disponível");
    expect(metrics(next.sales).revenue).toBe(0);
    expect(() => reverseSale(next, sale.id, "Repetida")).toThrow();
  });
  it("exige motivo de cancelamento", () =>
    expect(() =>
      reverseSale(completeSale(initialState(), sale), sale.id, ""),
    ).toThrow());
  it("registra troca e aquisição na mesma operação", () => {
    const trade = {
      ...initialState().bikes[1],
      id: "trade",
      status: "Indisponível" as const,
    };
    const next = completeSale(
      initialState(),
      { ...sale, tradeId: "trade", tradeValue: 10000 },
      trade,
    );
    expect(next.bikes).toHaveLength(7);
    expect(next.acquisitions[0].cost).toBe(10000);
    expect(next.sales[0].amount - next.sales[0].tradeValue).toBe(8000);
  });
  it("bloqueia troca incoerente e reversão com unidade revendida", () => {
    const trade = {
      ...initialState().bikes[1],
      id: "trade",
      status: "Vendido" as const,
    };
    expect(() =>
      completeSale(
        initialState(),
        { ...sale, tradeId: "trade", tradeValue: 19000 },
        trade,
      ),
    ).toThrow();
    const next = completeSale(
      initialState(),
      { ...sale, tradeId: "trade", tradeValue: 10000 },
      trade,
    );
    expect(() => reverseSale(next, sale.id, "Desistência")).toThrow();
  });
  it("filtra relatórios por período e dimensões", () => {
    const f = {
      start: "2026-12-01",
      end: "2026-12-31",
      seller: "",
      source: "Site",
      method: "Pix",
      status: "Concluída",
    };
    expect(reportSales([sale], f)).toHaveLength(1);
    expect(reportSales([sale], { ...f, seller: "Outro" })).toHaveLength(0);
    expect(reportSales([sale], { ...f, end: "2026-12-14" })).toHaveLength(0);
  });
});
