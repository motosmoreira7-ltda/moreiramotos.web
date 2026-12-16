export const COMPANY_SETTINGS_DRAFT_KEY = "moreira-company-settings-draft";

export function mergeCompanySettingsDraft<T extends object>(remote: T, rawDraft: string | null): T {
  if (!rawDraft) return remote;
  try { return { ...remote, ...(JSON.parse(rawDraft) as Partial<T>) }; }
  catch { return remote; }
}

export function hasDraft(rawDraft: string | null) { return Boolean(rawDraft); }
