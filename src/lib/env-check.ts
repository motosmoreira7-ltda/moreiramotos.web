import { requireSupabase } from "./supabase";
export async function checkSupabaseConnection() { const { error } = await requireSupabase().from("payment_settings").select("method").limit(1); return { ok: !error, error }; }
