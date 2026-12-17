import { describe, expect, it } from "vitest";
import { PUBLIC_PROMOTIONS_SELECT } from "./supabase-data";

const ACTIVE_PROMOTIONS_COLUMNS = [
  "promotion_id", "motorcycle_id", "promotional_price_cents", "starts_on", "ends_on", "brand", "model", "version",
  "manufacture_year", "model_year", "kilometers", "color", "engine_cc", "fuel", "condition", "asking_price_cents", "featured", "description",
];

describe("contrato público de promoções", () => {
  it("usa promotion_id sem confundir com motorcycle_id", () => {
    expect(PUBLIC_PROMOTIONS_SELECT.split(", ")).toEqual(ACTIVE_PROMOTIONS_COLUMNS);
    expect(PUBLIC_PROMOTIONS_SELECT.split(", ")).not.toContain("id");
    expect(PUBLIC_PROMOTIONS_SELECT.split(", ")).not.toContain("features");
  });
});
