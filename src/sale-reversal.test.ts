import { describe, expect, it } from "vitest";
import { normalizeReversalReason } from "./supabase-data";

describe("reversão transacional de venda", () => {
  it("normaliza o motivo antes de enviá-lo ao backend", () => {
    expect(normalizeReversalReason("  erro de cadastro  ")).toBe("erro de cadastro");
  });

  it("rejeita motivo vazio ou somente espaços", () => {
    expect(() => normalizeReversalReason("")).toThrow();
    expect(() => normalizeReversalReason("   ")).toThrow();
  });
});
