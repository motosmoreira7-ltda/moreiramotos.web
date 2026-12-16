import { describe, expect, it } from "vitest";
import { selectHomeBikes } from "./Public";

describe("seleção de motos da Home", () => {
  it("prioriza destaques disponíveis e completa com não destacados", () => {
    const bikes = [{ id: "a", featured: false }, { id: "b", featured: true }, { id: "c", featured: false }];
    expect(selectHomeBikes(bikes, 3).map((bike) => bike.id)).toEqual(["b", "a", "c"]);
  });
  it("respeita limite e não duplica registros", () => {
    const bikes = [{ id: "a", featured: true }, { id: "a", featured: false }, { id: "b", featured: false }];
    expect(selectHomeBikes(bikes, 3).map((bike) => bike.id)).toEqual(["a", "b"]);
  });
  it("retorna vazio quando não há motos disponíveis", () => {
    expect(selectHomeBikes([], 3)).toEqual([]);
  });
});
