import { describe, expect, it } from "vitest";
import { hasCompanySettingsChanges, hasDraft, mergeCompanySettingsDraft } from "./drafts";

describe("draft de configurações", () => {
  it("restaura alterações textuais sobre a configuração remota", () => {
    expect(mergeCompanySettingsDraft({ whatsapp: "111", instagram: "old" }, JSON.stringify({ whatsapp: "222" }))).toEqual({ whatsapp: "222", instagram: "old" });
  });
  it("não substitui a configuração remota quando não há draft ou o draft é inválido", () => {
    const remote = { whatsapp: "111" };
    expect(mergeCompanySettingsDraft(remote, null)).toEqual(remote);
    expect(mergeCompanySettingsDraft(remote, "{" )).toEqual(remote);
    expect(hasDraft(null)).toBe(false);
  });
  it("detecta alterações após a hidratação remota", () => {
    const persisted = { name: "Moreira Motos", whatsapp: "88981518594", instagram: "@moreira_motos7", address: "Rua A", hours: "8h", about: "", lowStock: 0 };
    expect(hasCompanySettingsChanges({ ...persisted, address: "Rua B" }, persisted)).toBe(true);
    expect(hasCompanySettingsChanges(persisted, persisted)).toBe(false);
    expect(hasCompanySettingsChanges(persisted, persisted, true)).toBe(true);
  });
});
