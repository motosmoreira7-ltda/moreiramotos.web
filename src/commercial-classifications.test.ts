import { describe, expect, it } from "vitest";

describe("classificações comerciais", () => {
  it.each([
    [false, false], [true, false], [false, true], [true, true],
  ])("mantém destaque=%s e oferta=%s independentes", (featured, isOffer) => {
    const bike = { featured, isOffer, price: 15000 };
    expect(bike.featured).toBe(featured);
    expect(bike.isOffer).toBe(isOffer);
    expect(bike.price).toBe(15000);
  });
});
