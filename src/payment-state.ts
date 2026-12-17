export type PaymentSettingsLoadState = "not-loaded" | "loading" | "loaded" | "error";
export type PaymentSettingsViewState = "loading" | "ready" | "error";

export function paymentSettingsViewState(status: PaymentSettingsLoadState): PaymentSettingsViewState {
  if (status === "error") return "error";
  if (status === "loaded") return "ready";
  return "loading";
}
