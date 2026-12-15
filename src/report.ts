import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { metrics, money, day, type State, type Sale } from "./domain";
export async function buildReport(
  state: State,
  sales: Sale[],
  filters: Record<string, string>,
) {
  const doc = new jsPDF();
  const m = metrics(sales);
  doc.setFillColor(10, 10, 10);
  doc.rect(0, 0, 210, 35, "F");
  doc.setTextColor(255);
  doc.setFontSize(20);
  doc.text(state.settings.name, 14, 17);
  doc.setFontSize(10);
  doc.text("Relatório comercial — DEMONSTRAÇÃO", 14, 26);
  if (state.settings.logo) {
    const img = new Image();
    img.src = state.settings.logo;
    await img.decode();
    const ratio = img.naturalWidth / img.naturalHeight;
    doc.addImage(
      img,
      "PNG",
      165,
      5,
      Math.min(30, 23 * ratio),
      Math.min(23, 30 / ratio),
    );
  }
  doc.setTextColor(30);
  doc.setFontSize(10);
  doc.text(`Período: ${day(filters.start)} a ${day(filters.end)}`, 14, 44);
  doc.text(`Emitido: ${new Date().toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})}`, 14, 51);
  const filterText = Object.entries(filters)
    .filter(([k]) => !["start", "end"].includes(k))
    .map(
      ([k, v]) =>
        `${({ seller: "Vendedor", source: "Origem", method: "Pagamento", status: "Status" } as Record<string, string>)[k] || k}: ${v || "Todos"}`,
    )
    .join(" | ");
  doc.text(doc.splitTextToSize(filterText, 180), 14, 58);
  doc.text(
    `Faturamento: ${money(m.revenue)} | Vendas confirmadas: ${m.count} | Ticket: ${money(m.ticket)}`,
    14,
    76,
  );
  autoTable(doc, {
    startY: 84,
    head: [
      ["Data", "Moto", "Vendedor", "Origem", "Modalidade", "Valor", "Situação"],
    ],
    body: sales.map((s) => [
      day(s.date),
      state.bikes.find((b) => b.id === s.bikeId)?.model || s.bikeId,
      s.seller,
      s.source,
      s.method,
      money(s.amount),
      `${s.status} / ${s.confirmed ? "Confirmado" : "Pendente"}`,
    ]),
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [201, 31, 36] },
    foot: [["Total confirmado", "", "", "", "", money(m.revenue), ""]],
    margin: { bottom: 23 },
  });
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(90);
    doc.text(
      "Dados fictícios. Documento de revisão, sem validade comercial.",
      14,
      283,
    );
    doc.text(`Página ${i} de ${pages}`, 170, 283);
  }
  return doc;
}
