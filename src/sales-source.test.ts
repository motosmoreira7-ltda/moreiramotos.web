import { describe, expect, it } from "vitest";
import { salesSourceFromDb, salesSourceToDb } from "./supabase-data";

describe("origens comerciais de venda", () => {
  it.each([["Site", "site"], ["Balcão", "counter"]] as const)("mapeia %s para o enum %s", (label, value) => {
    expect(salesSourceToDb[label]).toBe(value);
  });

  it.each([["site", "Site"], ["counter", "Balcão"]] as const)("converte %s para o label %s", (value, label) => {
    expect(salesSourceFromDb[value]).toBe(label);
  });
});
