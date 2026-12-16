export const COMPANY_SETTINGS_DRAFT_KEY = "moreira-company-settings-draft";

export function mergeCompanySettingsDraft<T extends object>(remote: T, rawDraft: string | null): T {
  if (!rawDraft) return remote;
  try { return { ...remote, ...(JSON.parse(rawDraft) as Partial<T>) }; }
  catch { return remote; }
}

export function hasDraft(rawDraft: string | null) { return Boolean(rawDraft); }

export function hasCompanySettingsChanges(
  draft: { name: string; whatsapp: string; instagram: string; address: string; hours: string; about: string; lowStock: number },
  persisted: { name: string; whatsapp: string; instagram: string; address: string; hours: string; about: string; lowStock: number },
  hasSelectedLogo = false,
) {
  return hasSelectedLogo || ["name", "whatsapp", "instagram", "address", "hours", "about", "lowStock"].some((key) =>
    draft[key as keyof typeof draft] !== persisted[key as keyof typeof persisted],
  );
}
