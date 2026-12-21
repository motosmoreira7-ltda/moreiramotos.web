import { describe, expect, it, vi } from "vitest";
import type { Sale } from "./domain";
import { persistSale, tradePayload, saleDraftPayload, salePaymentPayload, saleFromRow } from "./supabase-data";

const sale: Sale = {
  id: "sale-1", bikeId: "bike-1", customer: "Cliente", seller: "Vendedor", sellerId: "seller-1",
  source: "Site", method: "Pix", amount: 21500, confirmed: false, status: "Concluída", date: "2026-12-16", tradeValue: 0,
};

describe("persistência transacional de venda", () => {
  it("mapeia o snapshot de custo e preserva null", () => {
    const base = { id: "sale-1", motorcycle_id: "bike-1", customer_id: "customer-1", seller_id: "seller-1", source: "site", payment_method: "pix", amount_cents: 3000000, confirmed: true, status: "completed", sale_date: "2026-12-18T00:00:00Z", cancellation_reason: null };
    expect(saleFromRow({ ...base, cost_snapshot_cents: 2200000 }).costSnapshotCents).toBe(2200000);
    expect(saleFromRow({ ...base, cost_snapshot_cents: null }).costSnapshotCents).toBeNull();
  });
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

const client = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock("./lib/supabase", () => ({ requireSupabase: () => client }));

const bros = { ...sale, amount: 27000, confirmed: true, tradeValue: 18000 };
const fan = { brand: "Honda", model: "Fan 160", year: 2025, cost: 18000, price: 20000 };

function setup() {
  const writes: [string, unknown][] = [];
  let draft = false;
  client.from.mockImplementation((table: string) => {
    const query = {
      select: () => query,
      eq: () => table === "sale_payments" ? { data: [writes[2][1]] } : query,
      maybeSingle: () => ({ data: draft ? { status: "draft", customer_id: "customer" } : null }),
      insert: (row: unknown) => {
        writes.push([table, row]);
        if (table === "sales") draft = true;
        return query;
      },
      single: () => ({ data: { id: table === "sales" ? sale.id : "customer" } }),
    };
    return query;
  });
  client.rpc.mockReset().mockResolvedValue({ data: { id: sale.id, confirmed: true, status: "completed" } });
  return writes;
}

describe("confirmação de venda", () => {
  it("mantém venda comum com pagamento total e confirm_sale", async () => {
    const writes = setup();
    await persistSale(sale, "owner");
    expect(writes[2]).toEqual(["sale_payments", expect.objectContaining({ amount_cents: 2150000 })]);
    expect(client.rpc).toHaveBeenCalledWith("confirm_sale", { target_sale_id: sale.id });
  });

  it("registra somente a diferença e confirma a composição na RPC", async () => {
    const writes = setup();
    await expect(persistSale(bros, "owner", fan)).resolves.toMatchObject({ confirmed: true, amount: 27000 });
    expect(writes.map(([table]) => table)).toEqual(["customers", "sales", "sale_payments"]);
    expect(writes[1][1]).toMatchObject({ amount_cents: 2700000, status: "draft", confirmed: false });
    expect(writes[2][1]).toMatchObject({ amount_cents: 900000, method: "pix", confirmed: false });
    expect(client.rpc).toHaveBeenCalledExactlyOnceWith("confirm_sale_with_trade_in", {
      target_sale_id: sale.id, trade_brand: "Honda", trade_model: "Fan 160", trade_model_year: 2025,
      trade_assessed_value_cents: 1800000, trade_future_asking_price_cents: 2000000, trade_notes: null,
    });
  });

  it("não insere pagamento de valor zero quando a troca cobre tudo", async () => {
    const writes = setup();
    await persistSale({ ...bros, amount: 18000 }, "owner", { ...fan, price: 0 });
    expect(writes).toHaveLength(2);
    expect(client.rpc).toHaveBeenCalledOnce();
  });

  it.each([{ brand: " " }, { model: "" }, { year: 2025.5 }, { cost: 0 }, { price: -1 }, { cost: 28000 }, { cost: 1.001 }])("recusa dados inválidos %o", (change) => {
    const trade = { ...fan, ...change };
    expect(() => tradePayload({ ...bros, tradeValue: trade.cost }, trade)).toThrow();
  });

  it("exige recebimento integral antes de gravar", async () => {
    const writes = setup();
    await expect(persistSale({ ...bros, confirmed: false }, "owner", fan)).rejects.toThrow(/integral/);
    expect(writes).toHaveLength(0);
  });

  it("recusa erro, permite nova tentativa no mesmo draft sem duplicar pagamentos", async () => {
    const writes = setup();
    client.rpc.mockResolvedValueOnce({ error: { message: "payment mismatch" } });
    await expect(persistSale(bros, "owner", fan)).rejects.toThrow(/composição/);
    await persistSale(bros, "owner", fan);
    expect(writes).toHaveLength(3);
    expect(client.rpc).toHaveBeenCalledTimes(2);
  });

  it("reidrata a troca com ID real e mantém o snapshot da moto vendida", () => {
    expect(saleFromRow({
      id: sale.id, motorcycle_id: "bros", customer_id: null, seller_id: null, source: "site",
      payment_method: "pix", amount_cents: 2700000, cost_snapshot_cents: 2100000,
      confirmed: true, status: "completed", sale_date: sale.date, cancellation_reason: null,
      trade_ins: [{ received_motorcycle_id: "fan", assessed_value_cents: 1800000 }],
    })).toMatchObject({ tradeId: "fan", tradeValue: 18000, amount: 27000, costSnapshotCents: 2100000 });
  });
});
