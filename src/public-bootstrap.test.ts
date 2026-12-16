import { describe, expect, it } from "vitest";
import { isAdminRoute, isPublicRoute } from "./public-bootstrap";
import { instagramLabel } from "./ui";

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
  it("trata o painel inteiro como namespace administrativo", () => {
    expect(isAdminRoute("/painel")).toBe(true);
    expect(isAdminRoute("/painel/estoque")).toBe(true);
    expect(isAdminRoute("/painel/configuracoes")).toBe(true);
    expect(isAdminRoute("/motos")).toBe(false);
  });
  it("deriva o identificador do Instagram da configuração persistida", () => {
    expect(instagramLabel("https://www.instagram.com/moreira_motos7/")).toBe("@moreira_motos7");
    expect(instagramLabel("")).toBe("Instagram");
  });
});
