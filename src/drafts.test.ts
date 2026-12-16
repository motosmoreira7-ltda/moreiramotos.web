import { describe, expect, it } from "vitest";
import { hasDraft, mergeCompanySettingsDraft } from "./drafts";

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
});
