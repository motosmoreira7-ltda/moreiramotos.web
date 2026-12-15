import type { PaymentSettings } from "./domain";
import { requireSupabase } from "./lib/supabase";

type PaymentRow = {
  id: string;
  method: "pix" | "cash" | "card" | "financing";
  enabled: boolean;
  discount_percent: number;
  monthly_rate_percent: number | null;
  min_entry_cents: number | null;
  max_installments: number | null;
};
type CardRuleRow = { payment_setting_id: string; installments: number; adjustment_percent: number };

export async function loadPaymentSettings(): Promise<PaymentSettings> {
  const client = requireSupabase();
  const [{ data: payments, error: paymentsError }, { data: rules, error: rulesError }] = await Promise.all([
    client.from("payment_settings").select("id, method, enabled, discount_percent, monthly_rate_percent, min_entry_cents, max_installments"),
    client.from("card_installment_rules").select("payment_setting_id, installments, adjustment_percent").order("installments"),
  ]);
  if (paymentsError) throw paymentsError;
  if (rulesError) throw rulesError;
  const rows = (payments ?? []) as PaymentRow[];
  const card = rows.find((row) => row.method === "card");
  const financing = rows.find((row) => row.method === "financing");
  const byMethod = (method: "pix" | "cash") => {
    const row = rows.find((item) => item.method === method);
    return { enabled: row?.enabled ?? false, discountPercent: Number(row?.discount_percent ?? 0), discountCents: 0 };
  };
  const cardRules = ((rules ?? []) as CardRuleRow[]).map((rule) => ({
    installments: rule.installments,
    adjustmentPercent: Number(rule.adjustment_percent),
    adjustmentCents: 0,
  }));
  const financingMax = financing?.max_installments ?? 0;
  return {
    pix: byMethod("pix"),
    cash: byMethod("cash"),
    card: { enabled: card?.enabled ?? false, discountPercent: Number(card?.discount_percent ?? 0), discountCents: 0, rules: cardRules },
    financing: {
      enabled: financing?.enabled ?? false,
      discountPercent: Number(financing?.discount_percent ?? 0),
      discountCents: 0,
      minEntryCents: financing?.min_entry_cents ?? 0,
      monthlyRatePercent: Number(financing?.monthly_rate_percent ?? 0),
      terms: Array.from({ length: financingMax }, (_, index) => ({ installments: index + 1, adjustmentPercent: 0, adjustmentCents: 0 })),
    },
  };
}

export async function savePaymentSettings(settings: PaymentSettings, userId: string) {
  const client = requireSupabase();
  const rows = [
    { method: "pix", enabled: settings.pix.enabled, discount_percent: settings.pix.discountPercent ?? 0, monthly_rate_percent: null, min_entry_cents: null, max_installments: null, updated_by: userId },
    { method: "cash", enabled: settings.cash.enabled, discount_percent: settings.cash.discountPercent ?? 0, monthly_rate_percent: null, min_entry_cents: null, max_installments: null, updated_by: userId },
    { method: "card", enabled: settings.card.enabled, discount_percent: settings.card.discountPercent ?? 0, monthly_rate_percent: null, min_entry_cents: settings.card.minEntryCents ?? 0, max_installments: settings.card.rules.length || null, updated_by: userId },
    { method: "financing", enabled: settings.financing.enabled, discount_percent: settings.financing.discountPercent ?? 0, monthly_rate_percent: settings.financing.monthlyRatePercent ?? 0, min_entry_cents: settings.financing.minEntryCents ?? 0, max_installments: settings.financing.terms.length || null, updated_by: userId },
  ] as const;
  const { data, error } = await client.from("payment_settings").upsert(rows, { onConflict: "method" }).select("id, method");
  if (error) throw error;
  const cardSetting = (data as Array<{ id: string; method: string }>).find((row) => row.method === "card");
  if (!cardSetting) throw new Error("Configuração de cartão não retornada.");
  const { error: deleteError } = await client.from("card_installment_rules").delete().eq("payment_setting_id", cardSetting.id);
  if (deleteError) throw deleteError;
  if (settings.card.rules.length) {
    const { error: insertError } = await client.from("card_installment_rules").insert(settings.card.rules.map((rule) => ({
      payment_setting_id: cardSetting.id,
      installments: rule.installments,
      adjustment_percent: rule.adjustmentPercent ?? 0,
    })));
    if (insertError) throw insertError;
  }
}
