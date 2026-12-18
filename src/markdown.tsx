import type { ElementType, ReactNode } from "react";

export type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; lines: string[] }
  | { type: "ul" | "ol"; items: string[] };

export function parseMarkdownBlocks(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => { if (paragraph.length) { blocks.push({ type: "paragraph", lines: paragraph }); paragraph = []; } };
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const unordered = /^\s*[-*+]\s+(.+)$/.exec(line);
    const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (!line.trim()) { flush(); continue; }
    if (heading) { flush(); blocks.push({ type: "heading", level: heading[1].length, text: heading[2] }); continue; }
    if (unordered || ordered) {
      flush(); const type = unordered ? "ul" : "ol"; const items = [((unordered ?? ordered) as RegExpExecArray)[1]];
      let nextIndex = index + 1;
      while (nextIndex < lines.length) {
        const next = type === "ul" ? /^\s*[-*+]\s+(.+)$/.exec(lines[nextIndex]) : /^\s*\d+[.)]\s+(.+)$/.exec(lines[nextIndex]);
        if (!next) break; items.push(next[1]); nextIndex++;
      }
      blocks.push({ type, items });
      index = nextIndex - 1;
      continue;
    }
    paragraph.push(line);
  }
  flush(); return blocks;
}

export function isSafeMarkdownUrl(value: string) {
  try { const url = new URL(value, "https://moreiramotos.local"); return ["http:", "https:", "mailto:"].includes(url.protocol); }
  catch { return false; }
}

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []; let rest = text; let key = 0;
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^\s)]+\))/;
  while (rest) {
    const match = pattern.exec(rest);
    if (!match) { nodes.push(rest); break; }
    if (match.index) nodes.push(rest.slice(0, match.index));
    const token = match[0];
    if (token.startsWith("**") || token.startsWith("__")) nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("*") || token.startsWith("_")) nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    else { const link = /^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(token); if (link && isSafeMarkdownUrl(link[2])) nodes.push(<a key={key++} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>); else nodes.push(token); }
    rest = rest.slice(match.index + token.length);
  }
  return nodes;
}

export function MarkdownContent({ source, className = "" }: { source: string; className?: string }) {
  return <div className={`markdown-content ${className}`.trim()}>{parseMarkdownBlocks(source).map((block, index) => {
    if (block.type === "heading") { const Tag = `h${block.level}` as ElementType; return <Tag key={index}>{inline(block.text)}</Tag>; }
    if (block.type === "ul" || block.type === "ol") { const Tag = block.type; return <Tag key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{inline(item)}</li>)}</Tag>; }
    if (block.type === "paragraph") return <p key={index}>{block.lines.map((line, lineIndex) => <span key={lineIndex}>{lineIndex > 0 && <br />}{inline(line)}</span>)}</p>;
    return null;
  })}</div>;
}
