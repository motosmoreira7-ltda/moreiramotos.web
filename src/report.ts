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
  doc.setFillColor(255, 255, 255); doc.rect(0, 0, 210, 48, "F");
  doc.setTextColor(...ink); doc.setFontSize(21); doc.setFont("helvetica", "bold"); doc.text(state.settings.name.toUpperCase(), 14, 14);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...muted); doc.text("Relatório comercial", 14, 22);
  doc.setFontSize(8); doc.text(`Período: ${day(filters.start)} — ${day(filters.end)}`, 14, 30);
  doc.text(`Emitido em: ${issued}`, 14, 37);
  doc.setDrawColor(...red); doc.setLineWidth(0.8); doc.line(14, 44, 196, 44);
  if (state.settings.logo) { const img = new Image(); img.src = state.settings.logo; await img.decode(); const ratio = img.naturalWidth / img.naturalHeight; doc.addImage(img, "PNG", 170, 5, Math.min(26, 21 * ratio), Math.min(23, 26 / ratio)); }
  doc.setTextColor(...ink); doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text("FILTROS APLICADOS", 14, 56); doc.setFont("helvetica", "normal");
  Object.entries(filters).filter(([key]) => !["start", "end"].includes(key)).forEach(([key, value], index) => { const x = 14 + (index % 4) * 45.5; const y = 64 + Math.floor(index / 4) * 9; doc.setTextColor(...muted); doc.setFontSize(7); doc.text(filterLabel(key).toUpperCase(), x, y); doc.setTextColor(...ink); doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.text(value || "Todos", x, y + 5); doc.setFont("helvetica", "normal"); });
  const kpis = [["FATURAMENTO", money(m.revenue)], ["VENDAS CONFIRMADAS", String(m.count)], ["TICKET MÉDIO", money(m.ticket)]];
  doc.setDrawColor(225, 225, 225); doc.line(14, 80, 196, 80); doc.setTextColor(...ink); doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text("RESUMO DO PERÍODO", 14, 88);
  kpis.forEach(([label, value], index) => { const x = 14 + index * 61; if (index > 0) { doc.setDrawColor(220, 220, 220); doc.line(x - 7, 94, x - 7, 110); } doc.setTextColor(...muted); doc.setFontSize(7); doc.setFont("helvetica", "bold"); doc.text(label, x, 98); doc.setTextColor(...ink); doc.setFontSize(11); doc.text(value, x, 106); });
  doc.setDrawColor(225, 225, 225); doc.line(14, 114, 196, 114); doc.setTextColor(...ink); doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text("VENDAS DO PERÍODO", 14, 122);
  autoTable(doc, { startY: 127, head: [["Data", "Moto", "Vendedor", "Origem", "Modalidade", "Valor", "Situação"]], body: sales.map((s) => [day(s.date), state.bikes.find((b) => b.id === s.bikeId)?.model || s.bikeId, s.seller, s.source, paymentLabel(s.method), money(s.amount), `${s.status} / ${s.confirmed ? "Confirmado" : "Pendente"}`]), foot: [["TOTAL CONFIRMADO", "", "", "", "", money(m.revenue), ""]], theme: "plain", styles: { font: "helvetica", fontSize: 7.5, textColor: ink, cellPadding: { top: 3, right: 2.5, bottom: 3, left: 2.5 }, lineColor: [220, 220, 220], lineWidth: 0.2, overflow: "linebreak" }, headStyles: { fillColor: [238, 238, 238], textColor: ink, fontStyle: "bold", lineWidth: 0, lineColor: red }, bodyStyles: { fillColor: [255, 255, 255] }, alternateRowStyles: { fillColor: [249, 249, 249] }, footStyles: { fillColor: [245, 245, 245], textColor: ink, fontStyle: "bold", lineColor: red, lineWidth: 0.5, halign: "right" }, columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 30 }, 2: { cellWidth: 38, fontSize: 7 }, 3: { cellWidth: 20 }, 4: { cellWidth: 26 }, 5: { cellWidth: 24, halign: "right" }, 6: { cellWidth: 24, fontSize: 7 } }, margin: { left: 14, right: 14, bottom: 22 } });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) { doc.setPage(page); doc.setDrawColor(220, 220, 220); doc.line(14, 280, 196, 280); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted); doc.text("Moreira Motos • Relatório Comercial", 14, 286); doc.text("Documento gerado a partir dos registros disponíveis no sistema.", 14, 291); doc.text(`Página ${page} de ${pages}`, 174, 286); }
  return doc;
}
