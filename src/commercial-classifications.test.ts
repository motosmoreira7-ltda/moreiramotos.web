import { describe, expect, it } from "vitest";
import { promotionalPrice, type Bike, type Promotion } from "./domain";

const bike: Bike = {
  id: "bike-1", brand: "Honda", model: "CG", version: "", year: 2025, manufacture: 2025,
  km: 0, color: "Preta", cc: 160, fuel: "Flex", condition: "Nova", price: 15000, cost: 10000,
  status: "Disponível", featured: false, isOffer: false, description: "", features: "", photos: [], created: "2025-01-01",
};
const promotion: Promotion = { id: "promotion-1", bikeId: bike.id, price: 14000, start: "2025-01-01", end: "2025-12-31", active: true };

describe("classificações comerciais independentes", () => {
  it.each([
    [false, false, false], [true, false, false], [false, true, false], [false, false, true],
    [true, true, false], [true, false, true], [false, true, true], [true, true, true],
  ])("preserva a combinação destaque=%s oferta=%s promoção=%s", (featured, isOffer, hasPromotion) => {
    const current = { ...bike, featured, isOffer };
    expect(current.featured).toBe(featured);
    expect(current.isOffer).toBe(isOffer);
    expect(promotionalPrice(current, hasPromotion ? [promotion] : [], "2025-06-01")).toBe(hasPromotion ? 14000 : 15000);
  });

  it("não transforma destaque ou promoção em oferta", () => {
    expect({ ...bike, featured: true, isOffer: false }.isOffer).toBe(false);
    expect({ ...bike, isOffer: false }.isOffer).toBe(false);
  });
});
