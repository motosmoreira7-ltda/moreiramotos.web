import { describe, expect, it } from "vitest";
import { validateCompanyLogo } from "./supabase-data";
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
});
