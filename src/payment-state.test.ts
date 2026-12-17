import { describe, expect, it } from "vitest";
import { paymentSettingsViewState } from "./payment-state";

describe("payment settings readiness", () => {
  it("keeps cold start and initial loading distinct from unavailable", () => {
    expect(paymentSettingsViewState("not-loaded")).toBe("loading");
    expect(paymentSettingsViewState("loading")).toBe("loading");
  });

  it("only exposes the simulator after real settings are loaded", () => {
    expect(paymentSettingsViewState("loaded")).toBe("ready");
  });

  it("keeps query failures as an explicit error state", () => {
    expect(paymentSettingsViewState("error")).toBe("error");
  });
});
