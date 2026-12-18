import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { metrics, money, day, type State, type Sale } from "./domain";

const red: [number, number, number] = [201, 31, 36];
const ink: [number, number, number] = [16, 16, 16];
const muted: [number, number, number] = [105, 105, 105];
const paymentLabel = (method: string) => ({ pix: "Pix", cash: "Dinheiro", card: "Cartão de crédito", financing: "Financiamento", mixed: "Pagamento misto" } as Record<string, string>)[method] || method;
const filterLabel = (key: string) => ({ seller: "Vendedor", source: "Origem", method: "Pagamento", status: "Status" } as Record<string, string>)[key] || key;

export async function buildReport(state: State, sales: Sale[], filters: Record<string, string>) {
  const doc = new jsPDF(); const m = metrics(sales);
  const issued = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  doc.setFillColor(...ink); doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255); doc.setFontSize(21); doc.setFont("helvetica", "bold"); doc.text(state.settings.name.toUpperCase(), 14, 14);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(220, 220, 220); doc.text("Relatório comercial", 14, 22);
  doc.setFontSize(8); doc.setTextColor(180, 180, 180); doc.text(`Período: ${day(filters.start)} — ${day(filters.end)}`, 14, 29);
  if (state.settings.logo) { const img = new Image(); img.src = state.settings.logo; await img.decode(); const ratio = img.naturalWidth / img.naturalHeight; doc.addImage(img, "PNG", 170, 5, Math.min(26, 21 * ratio), Math.min(23, 26 / ratio)); }
  doc.setTextColor(...ink); doc.setFontSize(8); doc.text(`Emitido em: ${issued}`, 14, 42);
  doc.setFont("helvetica", "bold"); doc.text("FILTROS APLICADOS", 14, 51); doc.setFont("helvetica", "normal");
  Object.entries(filters).filter(([key]) => !["start", "end"].includes(key)).forEach(([key, value], index) => { const x = 14 + (index % 4) * 46; const y = 58 + Math.floor(index / 4) * 9; doc.setTextColor(...muted); doc.text(filterLabel(key), x, y); doc.setTextColor(...ink); doc.setFont("helvetica", "bold"); doc.text(value || "Todos", x, y + 5); doc.setFont("helvetica", "normal"); });
  const kpis = [["FATURAMENTO", money(m.revenue)], ["VENDAS CONFIRMADAS", String(m.count)], ["TICKET MÉDIO", money(m.ticket)]];
  kpis.forEach(([label, value], index) => { const x = 14 + index * 61; doc.setFillColor(246, 246, 246); doc.setDrawColor(220, 220, 220); doc.roundedRect(x, 72, 57, 18, 2, 2, "FD"); doc.setTextColor(...muted); doc.setFontSize(7); doc.setFont("helvetica", "bold"); doc.text(label, x + 4, 78); doc.setTextColor(...ink); doc.setFontSize(11); doc.text(value, x + 4, 86); });
  autoTable(doc, { startY: 98, head: [["Data", "Moto", "Vendedor", "Origem", "Modalidade", "Valor", "Situação"]], body: sales.map((s) => [day(s.date), state.bikes.find((b) => b.id === s.bikeId)?.model || s.bikeId, s.seller, s.source, paymentLabel(s.method), money(s.amount), `${s.status} / ${s.confirmed ? "Confirmado" : "Pendente"}`]), foot: [["TOTAL CONFIRMADO", "", "", "", "", money(m.revenue), ""]], theme: "grid", styles: { font: "helvetica", fontSize: 8, textColor: ink, cellPadding: { top: 3, right: 3, bottom: 3, left: 3 }, lineColor: [225, 225, 225], lineWidth: 0.2, overflow: "linebreak" }, headStyles: { fillColor: red, textColor: [255, 255, 255], fontStyle: "bold" }, bodyStyles: { fillColor: [255, 255, 255] }, alternateRowStyles: { fillColor: [248, 248, 248] }, footStyles: { fillColor: ink, textColor: [255, 255, 255], fontStyle: "bold", halign: "right" }, columnStyles: { 0: { cellWidth: 23 }, 1: { cellWidth: 32 }, 2: { cellWidth: 37 }, 3: { cellWidth: 21 }, 4: { cellWidth: 27 }, 5: { cellWidth: 27, halign: "right" }, 6: { cellWidth: 33 } }, margin: { left: 14, right: 14, bottom: 22 } });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) { doc.setPage(page); doc.setDrawColor(220, 220, 220); doc.line(14, 280, 196, 280); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted); doc.text("Moreira Motos • Relatório Comercial", 14, 286); doc.text("Documento gerado a partir dos registros disponíveis no sistema.", 14, 291); doc.text(`Página ${page} de ${pages}`, 174, 286); }
  return doc;
}
