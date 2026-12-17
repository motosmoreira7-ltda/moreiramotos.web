import { describe, expect, it } from "vitest";
import { motorcycleMatchesQuery } from "./MotorcycleSearchSelect";
import { navigation } from "./Admin";
import type { Bike } from "./domain";

const bike = (id: string, model: string): Bike => ({
  id, brand: "Honda", model, version: "", year: 2026, manufacture: 2026,
  km: 0, color: "Branca", cc: 125, fuel: "Flex", condition: "Nova",
  price: 21000, cost: 0, status: "Disponível", featured: false, isOffer: false,
  description: "", features: "", photos: [], created: "2026-01-01",
});

describe("painel comercial", () => {
  it("removes the retired modules from navigation", () => {
    const labels = navigation.map(([, label]) => label);
    expect(labels).not.toContain("Equipe");
    expect(labels).not.toContain("Negociações");
  });

  it("searches motorcycles without merging equal models", () => {
    const units = [bike("one", "Biz 125"), bike("two", "Biz 125"), bike("three", "Titan 160")];
    expect(units.filter((item) => motorcycleMatchesQuery(item, "Biz")).map((item) => item.id)).toEqual(["one", "two"]);
    expect(units.filter((item) => motorcycleMatchesQuery(item, "inexistente"))).toHaveLength(0);
    expect(motorcycleMatchesQuery(units[2], " 160 ")).toBe(true);
  });
});
