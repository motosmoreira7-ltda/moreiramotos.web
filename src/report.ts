import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { grossMarginPercent, grossProfitCents, grossProfitMetrics, metrics, money, day, type State, type Sale } from "./domain";

const ink: [number, number, number] = [16, 16, 16];
const muted: [number, number, number] = [105, 105, 105];
const line: [number, number, number] = [220, 220, 220];
const paymentLabel = (method: string) => ({ pix: "Pix", cash: "Dinheiro", card: "Cartão de crédito", financing: "Financiamento", mixed: "Pagamento misto" } as Record<string, string>)[method] || method;
const filterLabel = (key: string) => ({ seller: "Vendedor", source: "Origem", method: "Pagamento", status: "Status" } as Record<string, string>)[key] || key;
const shortDate = (value: string) => { const formatted = day(value); const parts = formatted.split("/"); return parts.length === 3 ? `${parts[0]}/${parts[1]}/${parts[2].slice(-2)}` : formatted; };
const officialPdfLogo = "/images/Logo%20App%20-%20Capa.png";

const loadOfficialPdfLogo = async () => {
  const img = new Image();
  img.src = officialPdfLogo;
  await img.decode();
  return img;
};

export async function buildReport(state: State, sales: Sale[], filters: Record<string, string>) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const m = metrics(sales); const gross = grossProfitMetrics(sales);
  const issued = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const pageWidth = doc.internal.pageSize.getWidth(); const pageHeight = doc.internal.pageSize.getHeight();
  const left = 18; const right = pageWidth - 18; const contentWidth = right - left;

  doc.setFillColor(255, 255, 255); doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setTextColor(...ink); doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.text("Relatório comercial", left, 18);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...muted); doc.text(`Período: ${day(filters.start)} — ${day(filters.end)}`, left, 27); doc.text(`Emitido em: ${issued}`, left, 34);
  const img = await loadOfficialPdfLogo(); const ratio = img.naturalWidth / img.naturalHeight; const logoAreaWidth = 48; const logoAreaHeight = 30; const width = Math.min(46, logoAreaHeight * ratio); const height = Math.min(29, 46 / ratio); doc.addImage(img, "PNG", right - logoAreaWidth + (logoAreaWidth - width) / 2, 4 + (logoAreaHeight - height) / 2, width, height);
  doc.setDrawColor(...ink); doc.setLineWidth(0.35); doc.line(left, 42, right, 42);

  doc.setTextColor(...ink); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("FILTROS APLICADOS", left, 54);
  Object.entries(filters).filter(([key]) => !["start", "end"].includes(key)).forEach(([key, value], index) => { const x = left + index * (contentWidth / 4); doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(...muted); doc.text(filterLabel(key).toUpperCase(), x, 63); doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...ink); doc.text(value || "Todos", x, 69); });
  doc.setDrawColor(...line); doc.setLineWidth(0.25); doc.line(left, 78, right, 78);

  doc.setTextColor(...ink); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("RESUMO DO PERÍODO", left, 88);
  const kpis = [["FATURAMENTO", money(m.revenue)], ["LUCRO BRUTO", gross.grossProfit === null ? "—" : money(gross.grossProfit)], ["VENDAS CONFIRMADAS", String(m.count)], ["TICKET MÉDIO", money(m.ticket)]];
  kpis.forEach(([label, value], index) => { const x = left + index * (contentWidth / 4); if (index > 0) { doc.setDrawColor(...line); doc.setLineWidth(0.25); doc.line(x - 9, 93, x - 9, 111); } doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(...muted); doc.text(label, x, 99); doc.setFontSize(12); doc.setTextColor(...ink); doc.text(value, x, 108); });
  doc.setDrawColor(...line); doc.setLineWidth(0.25); doc.line(left, 116, right, 116); doc.setTextColor(...ink); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("VENDAS DO PERÍODO", left, 126);

  const rows = sales.map((s) => [shortDate(s.date), state.bikes.find((b) => b.id === s.bikeId)?.model || s.bikeId, s.seller || "—", s.source, paymentLabel(s.method), money(s.amount), grossProfitCents(s) === null ? "—" : money((Math.round(s.amount * 100) - grossProfitCents(s)!) / 100), grossProfitCents(s) === null ? "—" : money(grossProfitCents(s)! / 100), grossMarginPercent(s) === null ? "—" : `${grossMarginPercent(s)!.toFixed(2)}%`, `${s.status} / ${s.confirmed ? "Confirmado" : "Pendente"}`]);
  autoTable(doc, { startY: 131, head: [["Data", "Moto", "Vendedor", "Origem", "Pagamento", "Valor", "Custo", "Lucro", "Margem", "Situação"]], body: rows, foot: [[{ content: "TOTAL CONFIRMADO", colSpan: 5, styles: { halign: "left" } }, money(m.revenue), "", gross.grossProfit === null ? "—" : money(gross.grossProfit), "", ""]], theme: "plain", styles: { font: "helvetica", fontSize: 8, textColor: ink, halign: "center", valign: "middle", cellPadding: { top: 3.2, right: 2.4, bottom: 3.2, left: 2.4 }, lineColor: line, lineWidth: 0.2, overflow: "linebreak" }, headStyles: { fillColor: [238, 238, 238], textColor: ink, fontStyle: "bold", halign: "center", lineColor: line, lineWidth: 0.2 }, bodyStyles: { fillColor: [255, 255, 255] }, alternateRowStyles: { fillColor: [249, 249, 249] }, footStyles: { fillColor: [245, 245, 245], textColor: ink, fontStyle: "bold", lineColor: line, lineWidth: 0.2, halign: "center" }, columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 34 }, 2: { cellWidth: 42, fontSize: 7.5 }, 3: { cellWidth: 20 }, 4: { cellWidth: 25 }, 5: { cellWidth: 26 }, 6: { cellWidth: 24 }, 7: { cellWidth: 25 }, 8: { cellWidth: 18 }, 9: { cellWidth: 25, fontSize: 7.2 } }, margin: { left, right: pageWidth - right, bottom: 18 }, showHead: "everyPage", rowPageBreak: "avoid" });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) { doc.setPage(page); doc.setDrawColor(...line); doc.setLineWidth(0.25); doc.line(left, pageHeight - 14, right, pageHeight - 14); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted); doc.text("Moreira Motos • Relatório Comercial", left, pageHeight - 8); doc.text("Documento gerado a partir dos registros disponíveis no sistema.", left + 52, pageHeight - 8); doc.text(`Página ${page} de ${pages}`, right, pageHeight - 8, { align: "right" }); }
  return doc;
}
