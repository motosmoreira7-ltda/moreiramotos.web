import type { State, Bike, PaymentSettings } from "./domain";
import { today } from "./domain";
export const emptyBike: Omit<Bike, "id"> = {
  brand: "",
  model: "",
  version: "",
  year: 2025,
  manufacture: 2025,
  km: 0,
  color: "",
  cc: 160,
  fuel: "Flex",
  condition: "Usada",
  price: 0,
  cost: 0,
  status: "Disponível",
  featured: false,
  isOffer: false,
  description: "",
  features: "",
  photos: [],
  created: today(),
};
export const emptyPaymentSettings: PaymentSettings = {
  pix: { enabled: false, discountCents: 0, note: "" },
  cash: { enabled: false, discountCents: 0, note: "" },
  card: { enabled: false, minEntryCents: 0, rules: [], note: "" },
  financing: { enabled: false, minEntryCents: 0, terms: [], note: "" },
};
export function initialState(): State {
  return {
    bikes: [
      ["Honda", "CG 160 Titan", 2024, 8200, 18500, "Vermelha", 160],
      ["Yamaha", "Fazer FZ25", 2023, 12400, 23900, "Preta", 250],
      ["Honda", "XRE 300", 2022, 21000, 28500, "Cinza", 300],
      ["Yamaha", "MT-03", 2024, 4600, 32900, "Azul", 321],
      ["Honda", "Biz 125", 2025, 0, 17800, "Branca", 125],
      ["Yamaha", "Lander 250", 2023, 15600, 25900, "Verde", 250],
    ].map((v, i) => ({
      ...emptyBike,
      id: `demo-${i + 1}`,
      brand: v[0] as string,
      model: v[1] as string,
      year: v[2] as number,
      manufacture: v[2] as number,
      km: v[3] as number,
      price: v[4] as number,
      cost: (v[4] as number) * 0.8,
      color: v[5] as string,
      cc: v[6] as number,
      featured: i < 3,
      condition: i === 4 ? "Nova" : "Usada",
      description:
        "Exemplo para avaliação do catálogo. As especificações e os valores são ilustrativos e não constituem oferta.",
      features: "Dados ilustrativos; Revisar com o estoque real",
    })),
    deals: [
      {
        id: "deal-1",
        bikeId: "demo-2",
        customer: "Cliente de exemplo",
        seller: "Vendedor exemplo",
        source: "Site",
        stage: "Em atendimento",
        proposal: 23000,
        notes: "Negociação ilustrativa para revisão do fluxo.",
        created: today(),
      },
    ],
    sales: [],
    promotions: [
      {
        id: "promo-1",
        bikeId: "demo-1",
        price: 17900,
        start: "2020-01-01",
        end: "2099-12-31",
        active: true,
      },
    ],
    members: [
      {
        id: "owner-1",
        name: "Gestor exemplo",
        email: "gestor@example.com",
        role: "owner",
        active: true,
      },
      {
        id: "seller-1",
        name: "Vendedor exemplo",
        email: "vendedor@example.com",
        role: "seller",
        active: true,
      },
    ],
    audit: [],
    acquisitions: [],
    settings: {
      name: "MOREIRA MOTOS",
      whatsapp: "5588981518594",
      instagram: "https://www.instagram.com/moreira_motos7/",
      address: "",
      hours: "",
      about:
        "Sua próxima história começa sobre duas rodas. Conheça as motocicletas e converse com a equipe da Moreira Motos para encontrar a opção que combina com você.",
      logo: "",
      lowStock: 1,
        payment: emptyPaymentSettings,
    },
      simulations: [],
  };
}
