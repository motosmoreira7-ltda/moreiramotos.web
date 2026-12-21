import type { Bike, PaymentSettings, Sale, Settings, Status } from "./domain";
import { requireSupabase } from "./lib/supabase";

type PaymentRow = {
  id: string;
  method: "pix" | "cash" | "card" | "financing";
  enabled: boolean;
  discount_percent: number;
  monthly_rate_percent: number | null;
  min_entry_cents: number | null;
  max_installments: number | null;
};
type CardRuleRow = { payment_setting_id: string; installments: number; adjustment_percent: number };

type CatalogRow = {
  id: string; brand: string; model: string; version: string;
  manufacture_year: number; model_year: number; kilometers: number;
  color: string; engine_cc: number; fuel: string; condition: "new" | "used";
  asking_price_cents: number; status: string; featured: boolean; is_offer: boolean;
  description: string; features: string; created_at: string;
};
type CatalogImageRow = { id?: string; motorcycle_id: string; public_url: string | null; storage_path: string; thumbnail_url?: string | null; card_url?: string | null; product_url?: string | null; sort_order: number; is_primary?: boolean };
export type PublicCatalogQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  brand?: string;
  condition?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxKm?: number;
  order?: "recent" | "lowest" | "highest" | "year";
  limit?: number;
  featuredFirst?: boolean;
  offersOnly?: boolean;
};
export type PublicCatalogResult = { bikes: Bike[]; total: number };
type MotorcycleRow = CatalogRow & { kilometers: number; cost_cents: number; status: string; deleted_at: string | null };
type CompanySettingsRow = { name: string; whatsapp: string; instagram: string; address: string; hours: string; about: string; logo_path: string | null; low_stock_threshold: number };

function logSupabaseError(context: string, error: { code?: string; message?: string; details?: string; hint?: string }) {
  if (import.meta.env.DEV) console.error(context, {
    code: error.code, message: error.message, details: error.details, hint: error.hint,
  });
}

export function publicStorageUrl(path: string | null | undefined) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const client = requireSupabase();
  return client.storage.from("moreira-public").getPublicUrl(path).data.publicUrl;
}

export function companySettingsFromRow(row: CompanySettingsRow, logo = publicStorageUrl(row.logo_path)): Partial<Settings> {
  return { name: row.name, whatsapp: row.whatsapp, instagram: row.instagram, address: row.address, hours: row.hours, about: row.about, logo, lowStock: row.low_stock_threshold };
}

const statusToDb: Record<Status, string> = { "Disponível": "available", "Em negociação": "negotiating", Reservado: "reserved", Vendido: "sold", Indisponível: "unavailable", Arquivado: "archived" };
const statusFromDb: Record<string, Status> = { available: "Disponível", negotiating: "Em negociação", reserved: "Reservado", sold: "Vendido", unavailable: "Indisponível", archived: "Arquivado" };

function bikeFromRow(row: MotorcycleRow, images: CatalogImageRow[] = []): Bike {
  return {
    id: row.id, brand: row.brand, model: row.model, version: row.version, year: row.model_year, manufacture: row.manufacture_year,
    km: row.kilometers, color: row.color, cc: row.engine_cc, fuel: row.fuel, condition: row.condition === "new" ? "Nova" : "Usada",
    price: Number(row.asking_price_cents) / 100, cost: Number(row.cost_cents ?? 0) / 100, status: statusFromDb[row.status] ?? "Indisponível",
    featured: Boolean(row.featured), isOffer: Boolean(row.is_offer), description: row.description, features: row.features,
    photos: images.sort((a, b) => a.sort_order - b.sort_order).map((image) => image.product_url ?? image.card_url ?? image.public_url ?? image.storage_path),
    imageVariants: images.map((image) => ({ thumbnail: image.thumbnail_url ?? image.card_url ?? image.public_url ?? image.storage_path, card: image.card_url ?? image.public_url ?? image.storage_path, product: image.product_url ?? image.card_url ?? image.public_url ?? image.storage_path })), created: row.created_at.slice(0, 10),
    imageRecords: images.filter((image): image is CatalogImageRow & { id: string } => Boolean(image.id)).map((image) => ({ id: image.id, storagePath: image.storage_path, sortOrder: image.sort_order, isPrimary: Boolean(image.is_primary) })),
  };
}

export function motorcycleIdFromSlug(value: string | undefined) {
  const match = value?.match(/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i);
  return match?.[1] ?? null;
}

export async function loadPublicMotorcycle(motorcycleId: string): Promise<Bike | null> {
  const client = requireSupabase();
  const { data, error } = await client.from("motorcycle_catalog").select("id, brand, model, version, manufacture_year, model_year, kilometers, color, engine_cc, fuel, condition, asking_price_cents, status, featured, is_offer, description, features, created_at").eq("id", motorcycleId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as CatalogRow;
  const { data: images, error: imageError } = await client.from("motorcycle_catalog_images").select("motorcycle_id, public_url, storage_path, thumbnail_url, card_url, product_url, sort_order").eq("motorcycle_id", motorcycleId).order("sort_order");
  const safeImages = imageError ? [] : (images ?? []) as CatalogImageRow[];
  return bikeFromRow({ ...row, cost_cents: 0, deleted_at: null }, safeImages);
}

export async function loadInventory(): Promise<Bike[]> {
  const client = requireSupabase();
  const [{ data: motorcycles, error }, { data: images, error: imageError }] = await Promise.all([
    client.from("motorcycles").select("id, brand, model, version, manufacture_year, model_year, kilometers, color, engine_cc, fuel, condition, asking_price_cents, cost_cents, status, featured, is_offer, description, features, created_at, deleted_at").is("deleted_at", null).order("created_at", { ascending: false }),
    client.from("motorcycle_images").select("id, motorcycle_id, public_url, storage_path, sort_order, is_primary").order("sort_order"),
  ]);
  if (error) throw error;
  if (imageError) throw imageError;
  const rows = (images ?? []) as CatalogImageRow[];
  return ((motorcycles ?? []) as MotorcycleRow[]).map((row) => bikeFromRow(row, rows.filter((image) => image.motorcycle_id === row.id)));
}

const paymentMethodToDb: Record<string, "pix" | "cash" | "card" | "financing"> = { Pix: "pix", Dinheiro: "cash", "Cartão de crédito": "card", Financiamento: "financing", "Pagamento misto": "pix" };
export const salesSourceToDb: Record<string, "site" | "counter"> = { Site: "site", Balcão: "counter" };
export const salesSourceFromDb: Record<string, "Site" | "Balcão"> = { site: "Site", counter: "Balcão" };
const saleStatusFromDb: Record<string, Sale["status"]> = { completed: "Concluída", cancelled: "Cancelada" };
type SaleRow = { trade_ins?: { received_motorcycle_id: string | null; assessed_value_cents: number }[]; id: string; motorcycle_id: string | null; customer_id: string | null; seller_id: string | null; source: string; payment_method: string; amount_cents: number; cost_snapshot_cents: number | null; confirmed: boolean; status: string; sale_date: string; cancellation_reason: string | null; customers?: { full_name?: string | null } | { full_name?: string | null }[] | null; profiles?: { display_name?: string | null } | { display_name?: string | null }[] | null };

export function saleFromRow(row: SaleRow): Sale {
  const trade = row.trade_ins?.[0];
  const customer = Array.isArray(row.customers) ? row.customers[0] : row.customers;
  const seller = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return { id: row.id, bikeId: row.motorcycle_id ?? "", customer: customer?.full_name ?? "", seller: seller?.display_name ?? "", sellerId: row.seller_id ?? undefined, customerId: row.customer_id ?? undefined, source: salesSourceFromDb[row.source] ?? row.source, method: row.payment_method, amount: Number(row.amount_cents) / 100, costSnapshotCents: row.cost_snapshot_cents === null ? null : Number(row.cost_snapshot_cents), confirmed: Boolean(row.confirmed), status: saleStatusFromDb[row.status] ?? "Concluída", date: String(row.sale_date).slice(0, 10), tradeId: trade?.received_motorcycle_id ?? undefined, tradeValue: Number(trade?.assessed_value_cents ?? 0) / 100, reason: row.cancellation_reason ?? undefined };
}

export type SaleTrade = Pick<Bike, "brand" | "model" | "year" | "cost" | "price">;

export const saleCents = (value: number) => Math.round(value * 100);

function validMoney(value: number) {
  const cents = saleCents(value);
  return Number.isSafeInteger(cents) && cents / 100 === value;
}

export function tradePayload(sale: Sale, trade: SaleTrade) {
  if (!sale.confirmed) throw new Error("Confirme o recebimento integral, incluindo a troca.");
  if (!trade.brand.trim()) throw new Error("Informe a marca da moto recebida.");
  if (!trade.model.trim()) throw new Error("Informe o modelo da moto recebida.");
  if (!Number.isInteger(trade.year) || trade.year < 1950 || trade.year > new Date().getFullYear() + 2)
    throw new Error("Informe um ano válido para a moto recebida.");
  if (!validMoney(trade.cost) || trade.cost <= 0) throw new Error("Informe um valor atribuído positivo, com até dois decimais.");
  if (!validMoney(trade.price) || trade.price < 0) throw new Error("Informe um preço futuro igual ou superior a zero, com até dois decimais.");
  if (!validMoney(sale.amount) || sale.tradeValue !== trade.cost || trade.cost > sale.amount)
    throw new Error("Confira a composição. A troca não pode ultrapassar o valor da venda.");
  if (!paymentMethodToDb[sale.method] || sale.method === "Pagamento misto")
    throw new Error("Selecione uma modalidade financeira válida para a diferença.");
  return {
    target_sale_id: sale.id,
    trade_brand: trade.brand.trim(),
    trade_model: trade.model.trim(),
    trade_model_year: trade.year,
    trade_assessed_value_cents: saleCents(trade.cost),
    trade_future_asking_price_cents: saleCents(trade.price),
    trade_notes: null,
  };
}

function tradeFailure(message: string) {
  if (/already.*trade|trade.*(already|exists)|já.*troca/i.test(message)) return "Esta venda já possui uma motocicleta registrada como troca.";
  if (/unavailable|not available|indisponível|não está disponível/i.test(message)) return "A motocicleta selecionada não está disponível para venda.";
  if (/payment|amount|composi|pagamento|valor/i.test(message)) return "A composição da venda não corresponde ao valor total.";
  return "Não foi possível concluir a venda com troca. Confira os dados e tente novamente.";
}

export function saleDraftPayload(sale: Sale, customerId: string, userId: string) {
  const source = salesSourceToDb[sale.source];
  const method = paymentMethodToDb[sale.method];
  if (!source) throw new Error(`Origem de venda não suportada: ${sale.source}`);
  if (!method) throw new Error(`Modalidade de pagamento não suportada: ${sale.method}`);
  return { id: sale.id, motorcycle_id: sale.bikeId, customer_id: customerId, seller_id: sale.sellerId ?? userId, source, payment_method: method, amount_cents: saleCents(sale.amount), confirmed: false, status: "draft" as const, created_by: userId };
}

export function salePaymentPayload(saleId: string, sale: Sale, userId: string) {
  const method = paymentMethodToDb[sale.method];
  if (!method) throw new Error(`Modalidade de pagamento não suportada: ${sale.method}`);
  return { sale_id: saleId, method, amount_cents: saleCents(sale.amount) - saleCents(sale.tradeValue), confirmed: false, created_by: userId };
}

export async function loadSales(): Promise<Sale[]> {
  const { data, error } = await requireSupabase().from("sales").select("id, motorcycle_id, customer_id, seller_id, source, payment_method, amount_cents, cost_snapshot_cents, confirmed, status, sale_date, cancellation_reason, customers(full_name), profiles:seller_id(display_name), trade_ins(received_motorcycle_id, assessed_value_cents)").neq("status", "draft").order("sale_date", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => saleFromRow(row as SaleRow));
}

export async function persistSale(sale: Sale, userId: string, trade?: SaleTrade) {
  const args = trade && tradePayload(sale, trade);
  const client = requireSupabase();
  if (!args && sale.tradeValue) throw new Error("Informe os dados da moto recebida.");
  const existing = await client.from("sales").select("id, status, confirmed, customer_id").eq("id", sale.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data && !args) return sale;

  let customerId = existing.data?.customer_id;
  if (!existing.data) {
    const customer = await client.from("customers").insert({ full_name: sale.customer, created_by: userId }).select("id").single();
    if (customer.error) throw customer.error;
    customerId = String(customer.data.id);
    const draft = await client.from("sales").insert(saleDraftPayload(sale, customerId, userId)).select("id").single();
    if (draft.error) throw draft.error;
  } else if (existing.data.status === "completed" && existing.data.confirmed) {
    return { ...sale, customerId };
  } else if (existing.data.status !== "draft") {
    throw new Error("Esta venda não está mais disponível para confirmação.");
  }

  // Retry the same draft after an RPC failure without inserting a second payment.
  const payment = salePaymentPayload(sale.id, sale, userId);
  const previous = existing.data
    ? await client.from("sale_payments").select("amount_cents, method").eq("sale_id", sale.id)
    : null;
  if (previous?.error) throw previous.error;
  const saved = previous?.data ?? [];
  if (saved.length) {
    if (saved.length !== 1 || Number(saved[0].amount_cents) !== payment.amount_cents || saved[0].method !== payment.method)
      throw new Error("O pagamento do rascunho não corresponde à composição da venda.");
  } else if (payment.amount_cents > 0) {
    const result = await client.from("sale_payments").insert(payment).select("id").single();
    if (result.error) throw result.error;
  }

  const { data, error } = args
    ? await client.rpc("confirm_sale_with_trade_in", args)
    : await client.rpc("confirm_sale", { target_sale_id: sale.id });
  if (error) {
    if (!args) throw error;
    console.error("confirm_sale_with_trade_in", error.code, error.message);
    throw new Error(tradeFailure(error.message));
  }
  if (!data || (args && (data.id !== sale.id || data.status !== "completed" || data.confirmed !== true)))
    throw new Error("A venda não foi confirmada pelo servidor.");
  return { ...sale, customerId, confirmed: true, status: "Concluída" as const };
}

export async function confirmPersistedSale(saleId: string) {
  const { error } = await requireSupabase().rpc("confirm_sale", { target_sale_id: saleId });
  if (error) throw error;
}

export function normalizeReversalReason(reason: string) {
  const normalized = reason.trim();
  if (!normalized) throw new Error("Informe o motivo da reversão.");
  return normalized;
}

export async function reversePersistedSale(saleId: string, reason: string) {
  const reversalReason = normalizeReversalReason(reason);
  const { error } = await requireSupabase().rpc("reverse_sale", {
    target_sale_id: saleId,
    reversal_reason: reversalReason,
  });
  if (error) throw error;
}

export function motorcyclePayload(bike: Bike) {
  return {
    brand: bike.brand, model: bike.model, version: bike.version, manufacture_year: bike.manufacture, model_year: bike.year,
    kilometers: bike.km, color: bike.color, engine_cc: bike.cc, fuel: bike.fuel, condition: bike.condition === "Nova" ? "new" : "used",
    asking_price_cents: Math.round(bike.price * 100), cost_cents: Math.round(bike.cost * 100), status: statusToDb[bike.status], featured: bike.featured,
    description: bike.description, features: bike.features, is_offer: bike.isOffer,
  };
}

export function buildMotorcycleStoragePath(motorcycleId: string, fileName: string) {
  return `motorcycles/${motorcycleId}/${crypto.randomUUID()}-${fileName.replace(/[^a-z0-9._-]/gi, "-")}`;
}

export function validateMotorcycleFile(file: Pick<File, "type" | "size">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Formato de imagem não permitido.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Cada imagem deve ter no máximo 5 MB.");
}

const IMAGE_VARIANTS = [
  { name: "thumbnail", width: 240, height: 300 },
  { name: "card", width: 640, height: 800 },
  { name: "product", width: 1440, height: 1800 },
] as const;
type ImageVariantName = (typeof IMAGE_VARIANTS)[number]["name"];
type VariantUrls = Partial<Record<`${ImageVariantName}_url`, string | null>>;

async function toOptimizedWebp(file: Blob, maxWidth: number, maxHeight: number) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Não foi possível gerar a imagem WebP.")), "image/webp", 0.84));
}

async function uploadImageVariants(client: ReturnType<typeof requireSupabase>, sourcePath: string, source: Blob, existing: VariantUrls = {}) {
  const urls: VariantUrls = { ...existing };
  for (const variant of IMAGE_VARIANTS) {
    const key = `${variant.name}_url` as const;
    if (urls[key]) continue;
    const blob = await toOptimizedWebp(source, variant.width, variant.height);
    const path = `${sourcePath}.webp/${variant.name}.webp`;
    const { error } = await client.storage.from("moreira-public").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
    if (error) throw error;
    urls[key] = client.storage.from("moreira-public").getPublicUrl(path).data.publicUrl;
  }
  return urls;
}

export async function createMotorcycle(bike: Bike) {
  const client = requireSupabase();
  const { data, error } = await client.from("motorcycles").insert(motorcyclePayload(bike)).select("id").single();
  if (error) throw error;
  return String(data.id);
}

export async function updateMotorcycle(bike: Bike) {
  const client = requireSupabase();
  const { error } = await client.from("motorcycles").update(motorcyclePayload(bike)).eq("id", bike.id);
  if (error) throw error;
}

export async function uploadMotorcycleImages(motorcycleId: string, files: File[]) {
  const client = requireSupabase();
  const uploaded: string[] = [];
  const { data: existingImages, error: existingError } = await client.from("motorcycle_images").select("id").eq("motorcycle_id", motorcycleId);
  if (existingError) throw existingError;
  const sortOffset = existingImages?.length ?? 0;
  try {
    for (const [index, file] of files.entries()) {
      validateMotorcycleFile(file);
      const path = buildMotorcycleStoragePath(motorcycleId, file.name);
      const { error: uploadError } = await client.storage.from("moreira-public").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (uploadError) throw uploadError;
      uploaded.push(path);
      const publicUrl = client.storage.from("moreira-public").getPublicUrl(path).data.publicUrl;
      const variants = await uploadImageVariants(client, path, file);
      const { error: imageError } = await client.from("motorcycle_images").insert({ motorcycle_id: motorcycleId, storage_path: path, public_url: publicUrl, ...variants, alt_text: file.name, sort_order: sortOffset + index, is_primary: sortOffset === 0 && index === 0 });
      if (imageError) { await client.storage.from("moreira-public").remove([path]); throw imageError; }
    }
    return uploaded;
  } catch (error) {
    if (uploaded.length) await client.storage.from("moreira-public").remove(uploaded);
    throw error;
  }
}

export async function removeMotorcycleImages(motorcycleId: string, imageIds: string[]) {
  if (!imageIds.length) return;
  const client = requireSupabase();
  const { data: images, error: readError } = await client.from("motorcycle_images").select("id, storage_path, motorcycle_id").eq("motorcycle_id", motorcycleId).in("id", imageIds);
  if (readError) throw readError;
  const rows = (images ?? []) as Array<{ id: string; storage_path: string; motorcycle_id: string }>;
  if (!rows.length) return;
  const { error: deleteError } = await client.from("motorcycle_images").delete().eq("motorcycle_id", motorcycleId).in("id", rows.map((row) => row.id));
  if (deleteError) throw deleteError;
  const paths = rows.flatMap((row) => [row.storage_path, `${row.storage_path}.webp/thumbnail.webp`, `${row.storage_path}.webp/card.webp`, `${row.storage_path}.webp/product.webp`]);
  const { error: storageError } = await client.storage.from("moreira-public").remove(paths);
  if (storageError) throw storageError;
  const { data: remaining, error: remainingError } = await client.from("motorcycle_images").select("id").eq("motorcycle_id", motorcycleId).order("sort_order").limit(1);
  if (remainingError) throw remainingError;
  if (remaining?.[0]) {
    const { error: resetError } = await client.from("motorcycle_images").update({ is_primary: false }).eq("motorcycle_id", motorcycleId);
    if (resetError) throw resetError;
    const { error: primaryError } = await client.from("motorcycle_images").update({ is_primary: true }).eq("id", remaining[0].id);
    if (primaryError) throw primaryError;
  }
}

export async function optimizeExistingMotorcycleImages() {
  const client = requireSupabase();
  const { data: images, error } = await client.from("motorcycle_images").select("id, motorcycle_id, storage_path, public_url, thumbnail_url, card_url, product_url, sort_order").order("created_at");
  if (error) throw error;
  let optimized = 0;
  for (const image of (images ?? []) as (CatalogImageRow & { id: string })[]) {
    if (image.thumbnail_url && image.card_url && image.product_url) continue;
    const response = await fetch(image.public_url ?? publicStorageUrl(image.storage_path));
    if (!response.ok) throw new Error(`Não foi possível ler a imagem ${image.storage_path}.`);
    const variants = await uploadImageVariants(client, image.storage_path, await response.blob(), image);
    const { error: updateError } = await client.from("motorcycle_images").update(variants).eq("id", image.id);
    if (updateError) throw updateError;
    optimized += 1;
  }
  return { processed: optimized, total: images?.length ?? 0 };
}

export async function loadPublicSettings(): Promise<Partial<Settings>> {
  const client = requireSupabase();
  const { data: storefront, error } = await client.from("storefront_settings").select("name, whatsapp, instagram, address, hours, about, logo_path").maybeSingle();
  if (error) { logSupabaseError("Falha ao carregar configurações públicas", { code: error.code, message: error.message, details: error.details, hint: error.hint }); throw error; }
  if (!storefront) throw new Error("Configurações públicas não encontradas.");
  return { name: storefront.name, whatsapp: storefront.whatsapp, instagram: storefront.instagram, address: storefront.address, hours: storefront.hours, about: storefront.about, logo: publicStorageUrl(storefront.logo_path) };
}

export async function loadPublicData(query: PublicCatalogQuery = {}): Promise<PublicCatalogResult> {
  const client = requireSupabase();
  const pageSize = Math.min(Math.max(query.pageSize ?? query.limit ?? 12, 1), 12);
  const page = Math.max(query.page ?? 1, 1);
  let request = client.from("motorcycle_catalog")
    .select("id, brand, model, version, manufacture_year, model_year, kilometers, color, engine_cc, fuel, condition, asking_price_cents, status, featured, is_offer, description, features, created_at", { count: "exact" })
    .eq("status", "available");
  if (query.offersOnly) request = request.eq("is_offer", true);
  if (query.search) request = request.or(`brand.ilike.%${query.search}%,model.ilike.%${query.search}%`);
  if (query.brand) request = request.eq("brand", query.brand);
  if (query.condition) request = request.eq("condition", query.condition === "Nova" ? "new" : "used");
  if (query.minPrice !== undefined) request = request.gte("asking_price_cents", Math.round(query.minPrice * 100));
  if (query.maxPrice !== undefined) request = request.lte("asking_price_cents", Math.round(query.maxPrice * 100));
  if (query.minYear !== undefined) request = request.gte("model_year", query.minYear);
  if (query.maxKm !== undefined) request = request.lte("kilometers", query.maxKm);
  const order = query.order === "lowest" ? ["asking_price_cents", { ascending: true }] : query.order === "highest" ? ["asking_price_cents", { ascending: false }] : query.order === "year" ? ["model_year", { ascending: false }] : ["created_at", { ascending: false }];
  if (query.featuredFirst) request = request.order("featured", { ascending: false });
  request = request.order(order[0] as string, order[1] as { ascending: boolean });
  const { data: catalog, count, error: catalogError } = await request.range((page - 1) * pageSize, page * pageSize - 1);
  if (catalogError) { logSupabaseError("Falha ao carregar catálogo público", { code: catalogError.code, message: catalogError.message, details: catalogError.details, hint: catalogError.hint }); throw catalogError; }
  const ids = ((catalog ?? []) as CatalogRow[]).map((row) => row.id);
  const { data: images, error: imagesError } = ids.length
    ? await client.from("motorcycle_catalog_images").select("motorcycle_id, public_url, storage_path, thumbnail_url, card_url, product_url, sort_order").in("motorcycle_id", ids).order("sort_order")
    : { data: [], error: null };
  if (imagesError && import.meta.env.DEV) console.error("Falha ao carregar imagens públicas do catálogo", imagesError);
  const imageRows = (images ?? []) as CatalogImageRow[];
  const statusMap: Record<string, Bike["status"]> = { available: "Disponível", negotiating: "Em negociação", reserved: "Reservado", sold: "Vendido", archived: "Arquivado", unavailable: "Indisponível" };
  return { bikes: ((catalog ?? []) as CatalogRow[]).map((row) => ({
      id: row.id, brand: row.brand, model: row.model, version: row.version,
      year: row.model_year, manufacture: row.manufacture_year, km: row.kilometers,
      color: row.color, cc: row.engine_cc, fuel: row.fuel,
      condition: row.condition === "new" ? "Nova" : "Usada",
      price: Number(row.asking_price_cents) / 100, cost: 0,
      status: statusMap[row.status] ?? "Indisponível", featured: row.featured, isOffer: row.is_offer,
      description: row.description, features: row.features,
      photos: imageRows.filter((image) => image.motorcycle_id === row.id).map((image) => image.card_url ?? image.public_url ?? image.storage_path),
      imageVariants: imageRows.filter((image) => image.motorcycle_id === row.id).map((image) => ({ thumbnail: image.thumbnail_url ?? image.public_url ?? image.storage_path, card: image.card_url ?? image.public_url ?? image.storage_path, product: image.product_url ?? image.public_url ?? image.storage_path })),
      created: row.created_at.slice(0, 10),
  })), total: count ?? 0 };
}


export async function loadCompanySettings(): Promise<Partial<Settings>> {
  const { data, error } = await requireSupabase()
    .from("company_settings")
    .select("name, whatsapp, instagram, address, hours, about, logo_path, low_stock_threshold")
    .eq("singleton_key", "default")
    .single();
  if (error) { logSupabaseError("Falha ao carregar company_settings", error); throw error; }
  return companySettingsFromRow(data as CompanySettingsRow);
}

export async function loadPaymentSettings(): Promise<PaymentSettings> {
  const client = requireSupabase();
  const [{ data: payments, error: paymentsError }, { data: rules, error: rulesError }] = await Promise.all([
    client.from("payment_settings").select("id, method, enabled, discount_percent, monthly_rate_percent, min_entry_cents, max_installments"),
    client.from("card_installment_rules").select("payment_setting_id, installments, adjustment_percent").order("installments"),
  ]);
  if (paymentsError) throw paymentsError;
  if (rulesError) throw rulesError;
  const rows = (payments ?? []) as PaymentRow[];
  const card = rows.find((row) => row.method === "card");
  const financing = rows.find((row) => row.method === "financing");
  const byMethod = (method: "pix" | "cash") => {
    const row = rows.find((item) => item.method === method);
    return { enabled: row?.enabled ?? false, discountPercent: Number(row?.discount_percent ?? 0), discountCents: 0 };
  };
  const cardRules = ((rules ?? []) as CardRuleRow[]).map((rule) => ({
    installments: rule.installments,
    adjustmentPercent: Number(rule.adjustment_percent),
    adjustmentCents: 0,
  }));
  const financingMax = financing?.max_installments ?? 0;
  return {
    pix: byMethod("pix"),
    cash: byMethod("cash"),
    card: { enabled: card?.enabled ?? false, discountPercent: Number(card?.discount_percent ?? 0), discountCents: 0, rules: cardRules },
    financing: {
      enabled: financing?.enabled ?? false,
      discountPercent: Number(financing?.discount_percent ?? 0),
      discountCents: 0,
      minEntryCents: financing?.min_entry_cents ?? 0,
      monthlyRatePercent: Number(financing?.monthly_rate_percent ?? 0),
      terms: Array.from({ length: financingMax }, (_, index) => ({ installments: index + 1, adjustmentPercent: 0, adjustmentCents: 0 })),
    },
  };
}

export async function loadSalesProfiles(): Promise<Array<{ id: string; name: string; email: string; role: "owner" | "seller"; active: boolean }>> {
  const { data, error } = await requireSupabase().from("profiles").select("id, display_name, email, role, active").eq("active", true).in("role", ["owner", "seller"]).order("display_name");
  if (error) { logSupabaseError("Falha ao carregar vendedores", error); throw error; }
  return (data ?? []).filter((row) => row.role === "owner" || row.role === "seller").map((row) => ({ id: row.id, name: row.display_name || row.email || row.id, email: row.email ?? "", role: row.role, active: row.active }));
}

export async function savePaymentSettings(settings: PaymentSettings, userId: string) {
  const client = requireSupabase();
  const rows = paymentSettingsRows(settings, userId);
  const updated = [] as Array<{ id: string; method: string }>;
  for (const row of rows) {
    const { data, error } = await client.from("payment_settings").update(row).eq("method", row.method).select("id, method").single();
    if (error) { logSupabaseError(`Falha ao atualizar payment_settings (${row.method})`, error); throw error; }
    updated.push(data as { id: string; method: string });
  }
  const cardSetting = updated.find((row) => row.method === "card");
  if (!cardSetting) throw new Error("Configuração de cartão não retornada.");
  const { error: deleteError } = await client.from("card_installment_rules").delete().eq("payment_setting_id", cardSetting.id);
  if (deleteError) { logSupabaseError("Falha ao substituir card_installment_rules", deleteError); throw deleteError; }
  if (settings.card.rules.length) {
    const { error: insertError } = await client.from("card_installment_rules").insert(settings.card.rules.map((rule) => ({
      payment_setting_id: cardSetting.id,
      installments: rule.installments,
      adjustment_percent: rule.adjustmentPercent ?? 0,
    })));
    if (insertError) { logSupabaseError("Falha ao inserir card_installment_rules", insertError); throw insertError; }
  }
}

export function paymentSettingsRows(settings: PaymentSettings, userId: string) {
  return [
    { method: "pix", enabled: settings.pix.enabled, discount_percent: settings.pix.discountPercent ?? 0, monthly_rate_percent: null, min_entry_cents: null, max_installments: null, updated_by: userId },
    { method: "cash", enabled: settings.cash.enabled, discount_percent: settings.cash.discountPercent ?? 0, monthly_rate_percent: null, min_entry_cents: null, max_installments: null, updated_by: userId },
    { method: "card", enabled: settings.card.enabled, discount_percent: settings.card.discountPercent ?? 0, monthly_rate_percent: null, min_entry_cents: settings.card.minEntryCents ?? 0, max_installments: settings.card.rules.length || null, updated_by: userId },
    { method: "financing", enabled: settings.financing.enabled, discount_percent: settings.financing.discountPercent ?? 0, monthly_rate_percent: settings.financing.monthlyRatePercent ?? 0, min_entry_cents: settings.financing.minEntryCents ?? 0, max_installments: settings.financing.terms.length || null, updated_by: userId },
  ] as const;
}

export async function saveCompanySettings(settings: Settings, userId: string, logoPath?: string) {
  const client = requireSupabase();
  const payload = companySettingsPayload(settings, userId, logoPath);
  const { error } = await client.from("company_settings").update(payload).eq("singleton_key", "default").select("id").single();
  if (error) { logSupabaseError("Falha ao atualizar company_settings", error); throw error; }
}

export function companySettingsPayload(settings: Settings, userId: string, logoPath?: string) {
  const payload: Record<string, unknown> = {
    name: settings.name, whatsapp: settings.whatsapp,
    instagram: settings.instagram, address: settings.address, hours: settings.hours,
    about: settings.about,
    low_stock_threshold: settings.lowStock, updated_by: userId,
  };
  if (logoPath !== undefined) payload.logo_path = logoPath || null;
  return payload;
}

export async function uploadCompanyLogo(file: File) {
  validateCompanyLogo(file);
  const client = requireSupabase();
  const path = `branding/${crypto.randomUUID()}-${file.name.replace(/[^a-z0-9._-]/gi, "-")}`;
  const { error } = await client.storage.from("moreira-public").upload(path, file, { contentType: file.type, upsert: false });
  if (error) { logSupabaseError("Falha ao enviar logo", error); throw error; }
  return { path, publicUrl: client.storage.from("moreira-public").getPublicUrl(path).data.publicUrl };
}

export function validateCompanyLogo(file: Pick<File, "type" | "size">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Escolha PNG, JPEG ou WebP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("A logo deve ter no máximo 5 MB.");
}

export async function removePublicFile(path: string) {
  const { error } = await requireSupabase().storage.from("moreira-public").remove([path]);
  if (error) logSupabaseError("Falha ao remover arquivo temporário", error);
}
