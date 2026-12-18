import { describe, expect, it } from "vitest";
import { isSafeMarkdownUrl, parseMarkdownBlocks } from "./markdown";

describe("markdown institucional", () => {
  it("preserva texto puro como parágrafo", () => {
    expect(parseMarkdownBlocks("Texto simples")).toEqual([{ type: "paragraph", lines: ["Texto simples"] }]);
  });
  it("reconhece headings e listas", () => {
    expect(parseMarkdownBlocks("## Título\n\n- Um\n- Dois\n\n1. Primeiro")).toEqual([
      { type: "heading", level: 2, text: "Título" }, { type: "ul", items: ["Um", "Dois"] }, { type: "ol", items: ["Primeiro"] },
    ]);
  });
  it("aceita links seguros e rejeita javascript", () => {
    expect(isSafeMarkdownUrl("https://example.com")).toBe(true);
    expect(isSafeMarkdownUrl("mailto:contato@example.com")).toBe(true);
    expect(isSafeMarkdownUrl("javascript:alert(1)")).toBe(false);
  });
});
