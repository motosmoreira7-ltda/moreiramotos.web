import { describe, expect, it } from "vitest";
import { isPublicRoute } from "./public-bootstrap";

describe("bootstrap público", () => {
  it("carrega Home, catálogo e detalhe em cold start", () => {
    expect(isPublicRoute("/")).toBe(true);
    expect(isPublicRoute("/motos")).toBe(true);
    expect(isPublicRoute("/motos/abc-123")).toBe(true);
  });
  it("mantém páginas públicas editoriais no bootstrap", () => {
    expect(isPublicRoute("/financiamento")).toBe(true);
    expect(isPublicRoute("/sobre")).toBe(true);
  });
  it("não carrega catálogo na tela de acesso nem no painel", () => {
    expect(isPublicRoute("/acesso")).toBe(false);
    expect(isPublicRoute("/painel/estoque")).toBe(false);
  });
});
