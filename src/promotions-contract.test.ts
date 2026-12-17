import { describe, expect, it } from "vitest";
import { PUBLIC_PROMOTIONS_SELECT } from "./supabase-data";

describe("contrato público de promoções", () => {
  it("usa promotion_id sem confundir com motorcycle_id", () => {
    expect(PUBLIC_PROMOTIONS_SELECT.split(", ")).toContain("promotion_id");
    expect(PUBLIC_PROMOTIONS_SELECT.split(", ")).toContain("motorcycle_id");
    expect(PUBLIC_PROMOTIONS_SELECT.split(", ")).not.toContain("id");
  });
});
