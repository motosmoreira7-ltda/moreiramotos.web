import { describe, expect, it } from "vitest";
import { emptyBike } from "./demo";
import { buildMotorcycleStoragePath, motorcyclePayload, validateMotorcycleFile } from "./supabase-data";

describe("fluxo de motocicletas persistidas", () => {
  it("mapeia o formulário para as colunas reais em centavos", () => {
    const payload = motorcyclePayload({ ...emptyBike, id: "bike-id", brand: "Honda", model: "CG", price: 18999.9, cost: 12000.01, condition: "Nova", status: "Disponível" });
    expect(payload).toMatchObject({ brand: "Honda", condition: "new", status: "available", asking_price_cents: 1899990, cost_cents: 1200001 });
  });
  it("gera path único dentro do diretório da motocicleta", () => {
    expect(buildMotorcycleStoragePath("bike-id", "foto minha!.jpg")).toMatch(/^motorcycles\/bike-id\/[0-9a-f-]+-foto-minha-.jpg$/);
  });
  it("rejeita MIME inválido e arquivo acima de 5 MB", () => {
    expect(() => validateMotorcycleFile({ type: "application/pdf", size: 10 })).toThrow("Formato");
    expect(() => validateMotorcycleFile({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toThrow("5 MB");
  });
  it("aceita imagens suportadas dentro do limite", () => {
    expect(() => validateMotorcycleFile({ type: "image/webp", size: 1024 })).not.toThrow();
  });
});
