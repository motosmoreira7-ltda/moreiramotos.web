import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { grossMarginPercent, grossProfitCents, grossProfitMetrics, metrics, money, day, type State, type Sale } from "./domain";

const ink: [number, number, number] = [16, 16, 16];
const muted: [number, number, number] = [105, 105, 105];
const paymentLabel = (method: string) => ({ pix: "Pix", cash: "Dinheiro", card: "Cartão de crédito", financing: "Financiamento", mixed: "Pagamento misto" } as Record<string, string>)[method] || method;
const filterLabel = (key: string) => ({ seller: "Vendedor", source: "Origem", method: "Pagamento", status: "Status" } as Record<string, string>)[key] || key;

export async function buildReport(state: State, sales: Sale[], filters: Record<string, string>) {
  const doc = new jsPDF(); const m = metrics(sales); const gross = grossProfitMetrics(sales);
  const issued = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  doc.setFillColor(255, 255, 255); doc.rect(0, 0, 210, 48, "F");
  doc.setTextColor(...ink); doc.setFontSize(15); doc.setFont("helvetica", "bold"); doc.text("Relatório comercial", 14, 16);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...muted);
  doc.setFontSize(8); doc.text(`Período: ${day(filters.start)} — ${day(filters.end)}`, 14, 30);
  doc.text(`Emitido em: ${issued}`, 14, 37);
  doc.setDrawColor(...ink); doc.setLineWidth(0.35); doc.line(14, 44, 196, 44);
  if (state.settings.logo) { const img = new Image(); img.src = state.settings.logo; await img.decode(); const ratio = img.naturalWidth / img.naturalHeight; const width = Math.min(25, 22 * ratio); const height = Math.min(22, 25 / ratio); doc.addImage(img, "PNG", 164 + (32 - width) / 2, 6 + (24 - height) / 2, width, height); }
  doc.setTextColor(...ink); doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text("FILTROS APLICADOS", 14, 56); doc.setFont("helvetica", "normal");
  Object.entries(filters).filter(([key]) => !["start", "end"].includes(key)).forEach(([key, value], index) => { const x = 14 + (index % 4) * 45.5; const y = 64 + Math.floor(index / 4) * 9; doc.setTextColor(...muted); doc.setFontSize(7); doc.text(filterLabel(key).toUpperCase(), x, y); doc.setTextColor(...ink); doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.text(value || "Todos", x, y + 5); doc.setFont("helvetica", "normal"); });
  const kpis = [["FATURAMENTO", money(m.revenue)], ["LUCRO BRUTO", gross.grossProfit === null ? "—" : money(gross.grossProfit)], ["VENDAS CONFIRMADAS", String(m.count)], ["TICKET MÉDIO", money(m.ticket)]];
  doc.setDrawColor(232, 232, 232); doc.setLineWidth(0.25); doc.line(14, 80, 196, 80); doc.setTextColor(...ink); doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text("RESUMO DO PERÍODO", 14, 88);
  kpis.forEach(([label, value], index) => { const x = 14 + index * 45.5; if (index > 0) { doc.setDrawColor(232, 232, 232); doc.setLineWidth(0.25); doc.line(x - 7, 94, x - 7, 110); } doc.setTextColor(...muted); doc.setFontSize(7); doc.setFont("helvetica", "bold"); doc.text(label, x, 98); doc.setTextColor(...ink); doc.setFontSize(10); doc.text(value, x, 106); });
  doc.setDrawColor(232, 232, 232); doc.setLineWidth(0.25); doc.line(14, 114, 196, 114); doc.setTextColor(...ink); doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text("VENDAS DO PERÍODO", 14, 122);
  autoTable(doc, { startY: 127, head: [["Data", "Moto", "Vendedor", "Origem", "Pagamento", "Valor", "Custo", "Lucro", "Margem", "Situação"]], body: sales.map((s) => [day(s.date), state.bikes.find((b) => b.id === s.bikeId)?.model || s.bikeId, s.seller, s.source, paymentLabel(s.method), money(s.amount), grossProfitCents(s) === null ? "—" : money((Math.round(s.amount * 100) - grossProfitCents(s)!) / 100), grossProfitCents(s) === null ? "—" : money(grossProfitCents(s)! / 100), grossMarginPercent(s) === null ? "—" : `${grossMarginPercent(s)!.toFixed(2)}%`, `${s.status} / ${s.confirmed ? "Confirmado" : "Pendente"}`]), foot: [[{ content: "TOTAL CONFIRMADO", colSpan: 5, styles: { halign: "left" } }, money(m.revenue), "", gross.grossProfit === null ? "—" : money(gross.grossProfit), "", ""]], theme: "plain", styles: { font: "helvetica", fontSize: 6.7, textColor: ink, cellPadding: { top: 3, right: 1.8, bottom: 3, left: 1.8 }, lineColor: [220, 220, 220], lineWidth: 0.2, overflow: "linebreak" }, headStyles: { fillColor: [238, 238, 238], textColor: ink, fontStyle: "bold", lineWidth: 0.2, lineColor: [220, 220, 220] }, bodyStyles: { fillColor: [255, 255, 255] }, alternateRowStyles: { fillColor: [249, 249, 249] }, footStyles: { fillColor: [245, 245, 245], textColor: ink, fontStyle: "bold", lineColor: [220, 220, 220], lineWidth: 0.2 }, columnStyles: { 0: { cellWidth: 17 }, 1: { cellWidth: 24 }, 2: { cellWidth: 28, fontSize: 6.2 }, 3: { cellWidth: 14 }, 4: { cellWidth: 18 }, 5: { cellWidth: 20, halign: "right" }, 6: { cellWidth: 17, halign: "right" }, 7: { cellWidth: 19, halign: "right" }, 8: { cellWidth: 12, halign: "right" }, 9: { cellWidth: 13, fontSize: 5.8 } }, margin: { left: 14, right: 14, bottom: 22 } });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) { doc.setPage(page); doc.setDrawColor(220, 220, 220); doc.line(14, 280, 196, 280); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted); doc.text("Moreira Motos • Relatório Comercial", 14, 286); doc.text("Documento gerado a partir dos registros disponíveis no sistema.", 14, 291); doc.text(`Página ${page} de ${pages}`, 174, 286); }
  return doc;
}
