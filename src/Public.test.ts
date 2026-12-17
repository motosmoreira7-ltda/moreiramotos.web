import { describe, expect, it } from "vitest";
import { selectHomeBikes } from "./Public";
import { motorcycleIdFromSlug } from "./supabase-data";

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
  it("extrai o UUID completo com hífens do slug", () => {
    const id = "46e13b67-677a-4a2e-8cfd-1f2e5d79c516";
    expect(motorcycleIdFromSlug(`honda-biz-125-${id}`)).toBe(id);
  });
  it("rejeita rota sem UUID completo", () => {
    expect(motorcycleIdFromSlug("honda-biz-125-1f2e5d79c516")).toBeNull();
  });
});
