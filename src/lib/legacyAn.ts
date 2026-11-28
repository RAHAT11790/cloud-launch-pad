// Old third-party rows (removed source) may still linger in Firebase; hide them.
const normalize = (value: unknown) => String(value || "").trim().toLowerCase();

const isLegacyAnKey = (key: unknown): boolean => /^(an_|an-mv|as_|as-mv)/.test(normalize(key));

const isLegacyAnValue = (value: any): boolean => {
  if (!value || typeof value !== "object") return false;
  return isLegacyAnKey(value.id) || Boolean(value.anSlug) || normalize(value.source) === "an" || normalize(value.displayAs) === "an";
};

export const isLegacyAnEntry = (keyOrValue: unknown, maybeValue?: any): boolean => {
  if (maybeValue === undefined) return isLegacyAnValue(keyOrValue);
  return isLegacyAnKey(keyOrValue) || isLegacyAnValue({ ...maybeValue, id: maybeValue?.id || keyOrValue });
};

export const stripLegacyAnItems = <T,>(items: T[] | undefined | null): T[] =>
  Array.isArray(items) ? (items.filter((item) => !isLegacyAnEntry(item)) as T[]) : [];
