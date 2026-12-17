import { describe, expect, it } from "vitest";
import type { Sale } from "./domain";
import { saleDraftPayload, salePaymentPayload } from "./supabase-data";

const sale: Sale = {
  id: "sale-1", bikeId: "bike-1", customer: "Cliente", seller: "Vendedor", sellerId: "seller-1",
  source: "Site", method: "Pix", amount: 21500, confirmed: false, status: "Concluída", date: "2026-12-16", tradeValue: 0,
};

describe("persistência transacional de venda", () => {
  it("cria payload de sale como draft e não confirmado", () => {
    expect(saleDraftPayload(sale, "customer-1", "owner-1")).toEqual(expect.objectContaining({
      id: "sale-1", seller_id: "seller-1", created_by: "owner-1", source: "site", payment_method: "pix",
      amount_cents: 2150000, status: "draft", confirmed: false,
    }));
  });

  it("cria pagamento vinculado em centavos e não confirmado", () => {
    expect(salePaymentPayload("sale-1", sale, "owner-1")).toEqual({
      sale_id: "sale-1", method: "pix", amount_cents: 2150000, confirmed: false, created_by: "owner-1",
    });
  });

  it("mantém seller autenticado quando não há seller selecionado", () => {
    expect(saleDraftPayload({ ...sale, sellerId: undefined }, "customer-1", "seller-1").seller_id).toBe("seller-1");
  });
});
