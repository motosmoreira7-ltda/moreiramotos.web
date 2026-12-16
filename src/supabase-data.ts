import type { Bike, PaymentSettings, Settings, Status } from "./domain";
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
  asking_price_cents: number; status: string; featured: boolean;
  description: string; features: string; created_at: string;
};
type CatalogImageRow = { motorcycle_id: string; public_url: string | null; storage_path: string; sort_order: number };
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
    featured: Boolean(row.featured), description: row.description, features: row.features,
    photos: images.sort((a, b) => a.sort_order - b.sort_order).map((image) => image.public_url ?? image.storage_path), created: row.created_at.slice(0, 10),
  };
}

export async function loadInventory(): Promise<Bike[]> {
  const client = requireSupabase();
  const [{ data: motorcycles, error }, { data: images, error: imageError }] = await Promise.all([
    client.from("motorcycles").select("id, brand, model, version, manufacture_year, model_year, kilometers, color, engine_cc, fuel, condition, asking_price_cents, cost_cents, status, featured, description, features, created_at, deleted_at").is("deleted_at", null).order("created_at", { ascending: false }),
    client.from("motorcycle_images").select("motorcycle_id, public_url, storage_path, sort_order").order("sort_order"),
  ]);
  if (error) throw error;
  if (imageError) throw imageError;
  const rows = (images ?? []) as CatalogImageRow[];
  return ((motorcycles ?? []) as MotorcycleRow[]).map((row) => bikeFromRow(row, rows.filter((image) => image.motorcycle_id === row.id)));
}

export function motorcyclePayload(bike: Bike) {
  return {
    brand: bike.brand, model: bike.model, version: bike.version, manufacture_year: bike.manufacture, model_year: bike.year,
    kilometers: bike.km, color: bike.color, engine_cc: bike.cc, fuel: bike.fuel, condition: bike.condition === "Nova" ? "new" : "used",
    asking_price_cents: Math.round(bike.price * 100), cost_cents: Math.round(bike.cost * 100), status: statusToDb[bike.status], featured: bike.featured,
    description: bike.description, features: bike.features,
  };
}

export function buildMotorcycleStoragePath(motorcycleId: string, fileName: string) {
  return `motorcycles/${motorcycleId}/${crypto.randomUUID()}-${fileName.replace(/[^a-z0-9._-]/gi, "-")}`;
}

export function validateMotorcycleFile(file: Pick<File, "type" | "size">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Formato de imagem não permitido.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Cada imagem deve ter no máximo 5 MB.");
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
      const { error: uploadError } = await client.storage.from("moreira-public").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploaded.push(path);
      const publicUrl = client.storage.from("moreira-public").getPublicUrl(path).data.publicUrl;
      const { error: imageError } = await client.from("motorcycle_images").insert({ motorcycle_id: motorcycleId, storage_path: path, public_url: publicUrl, alt_text: file.name, sort_order: sortOffset + index, is_primary: sortOffset === 0 && index === 0 });
      if (imageError) { await client.storage.from("moreira-public").remove([path]); throw imageError; }
    }
    return uploaded;
  } catch (error) {
    if (uploaded.length) await client.storage.from("moreira-public").remove(uploaded);
    throw error;
  }
}

export async function loadPublicSettings(): Promise<Partial<Settings>> {
  const client = requireSupabase();
  const { data: storefront, error } = await client.from("storefront_settings").select("name, whatsapp, instagram, address, hours, about, logo_path").maybeSingle();
  if (error) { logSupabaseError("Falha ao carregar configurações públicas", { code: error.code, message: error.message, details: error.details, hint: error.hint }); throw error; }
  if (!storefront) throw new Error("Configurações públicas não encontradas.");
  return { name: storefront.name, whatsapp: storefront.whatsapp, instagram: storefront.instagram, address: storefront.address, hours: storefront.hours, about: storefront.about, logo: publicStorageUrl(storefront.logo_path) };
}

export async function loadPublicData(): Promise<Bike[]> {
  const client = requireSupabase();
  const { data: catalog, error: catalogError } = await client.from("motorcycle_catalog").select("id, brand, model, version, manufacture_year, model_year, kilometers, color, engine_cc, fuel, condition, asking_price_cents, status, featured, description, features, created_at");
  const { data: images, error: imagesError } = await client.from("motorcycle_catalog_images").select("motorcycle_id, public_url, storage_path, sort_order").order("sort_order");
  if (catalogError) { logSupabaseError("Falha ao carregar catálogo público", { code: catalogError.code, message: catalogError.message, details: catalogError.details, hint: catalogError.hint }); throw catalogError; }
  if (import.meta.env.DEV) {
    if (imagesError) console.error("Falha ao carregar imagens públicas do catálogo", {
      code: imagesError.code, message: imagesError.message, details: imagesError.details, hint: imagesError.hint,
    });
  }
  const imageRows = (images ?? []) as CatalogImageRow[];
  const statusMap: Record<string, Bike["status"]> = { available: "Disponível", negotiating: "Em negociação", reserved: "Reservado", sold: "Vendido", archived: "Arquivado", unavailable: "Indisponível" };
  return ((catalog ?? []) as CatalogRow[]).map((row) => ({
      id: row.id, brand: row.brand, model: row.model, version: row.version,
      year: row.model_year, manufacture: row.manufacture_year, km: row.kilometers,
      color: row.color, cc: row.engine_cc, fuel: row.fuel,
      condition: row.condition === "new" ? "Nova" : "Usada",
      price: Number(row.asking_price_cents) / 100, cost: 0,
      status: statusMap[row.status] ?? "Indisponível", featured: row.featured,
      description: row.description, features: row.features,
      photos: imageRows.filter((image) => image.motorcycle_id === row.id).map((image) => image.public_url ?? image.storage_path),
      created: row.created_at.slice(0, 10),
  }));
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
