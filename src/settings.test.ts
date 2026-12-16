import { describe, expect, it } from "vitest";
import { companySettingsPayload, paymentSettingsRows, validateCompanyLogo } from "./supabase-data";
import { validatePaymentSettings } from "./simulation";
import type { PaymentSettings } from "./domain";

describe("configurações", () => {
  it("valida formato e tamanho da logo antes do upload", () => {
    expect(() => validateCompanyLogo({ type: "image/png", size: 5 * 1024 * 1024 })).not.toThrow();
    expect(() => validateCompanyLogo({ type: "image/gif", size: 10 })).toThrow("PNG, JPEG ou WebP");
    expect(() => validateCompanyLogo({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toThrow("5 MB");
  });

  it("separa validação de condições inválidas antes da persistência", () => {
    const settings = {
      pix: { enabled: true, discountPercent: 0 },
      cash: { enabled: false, discountPercent: 0 },
      card: { enabled: true, rules: [], minEntryCents: 0 },
      financing: { enabled: false, terms: [], minEntryCents: 0 },
    } as PaymentSettings;
    expect(() => validatePaymentSettings(settings)).toThrow("ao menos uma parcela");
  });

  it("monta payloads somente com colunas persistentes e em centavos", () => {
    const settings = {
      name: "Moreira Motos", whatsapp: "88981518594", instagram: "@moreira_motos7", address: "Rua A", hours: "8h", about: "", logo: "", lowStock: 0,
      payment: { pix: { enabled: true }, cash: { enabled: false }, card: { enabled: true, rules: [{ installments: 12, adjustmentPercent: 10, adjustmentCents: 0 }], minEntryCents: 0 }, financing: { enabled: true, terms: [{ installments: 24, adjustmentCents: 0 }], minEntryCents: 200000, monthlyRatePercent: 1.5 } },
    };
    expect(companySettingsPayload(settings, "user-id")).toEqual({ name: "Moreira Motos", whatsapp: "88981518594", instagram: "@moreira_motos7", address: "Rua A", hours: "8h", about: "", low_stock_threshold: 0, updated_by: "user-id" });
    const rows = paymentSettingsRows(settings.payment, "user-id");
    expect(rows.find((row) => row.method === "financing")).toMatchObject({ min_entry_cents: 200000, monthly_rate_percent: 1.5, max_installments: 1 });
    expect(rows.find((row) => row.method === "card")).toMatchObject({ max_installments: 1 });
  });
});
