import { describe, it, expect } from "vitest";
import { initialState, emptyBike } from "./demo";
import {
  available,
  bikeSchema,
  completeSale,
  reverseSale,
  metrics,
  promotionalPrice,
  reportSales,
  validatePromotion,
  whatsapp,
  OFFICIAL_WHATSAPP_NUMBER,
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
  it("centraliza o número oficial e preserva mensagens codificadas", () => {
    expect(OFFICIAL_WHATSAPP_NUMBER).toBe("5588981518594");
    expect(whatsapp("Olá, Moreira Motos!\nTenho interesse.")).toBe(
      "https://wa.me/5588981518594?text=Ol%C3%A1%2C%20Moreira%20Motos!%0ATenho%20interesse.",
    );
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
  it("promoções respeitam datas e valores", () => {
    const s = initialState();
    const p = s.promotions[0];
    expect(promotionalPrice(s.bikes[0], [p], "2026-12-15")).toBe(17900);
    expect(
      promotionalPrice(s.bikes[0], [{ ...p, end: "2025-01-01" }], "2026-12-15"),
    ).toBe(18500);
    expect(() =>
      validatePromotion({ ...p, price: 20000 }, s.bikes[0]),
    ).toThrow();
    expect(() =>
      validatePromotion(
        { ...p, start: "2026-12-16", end: "2026-12-15" },
        s.bikes[0],
      ),
    ).toThrow();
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
