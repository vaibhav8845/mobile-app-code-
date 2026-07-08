export function normalizePhoneNumber(value?: string | null) {
  const raw = String(value ?? '').trim();

  if (!raw) {
    return undefined;
  }

  const compact = raw.replace(/[^\d+]/g, '');
  const normalized = compact.startsWith('+')
    ? `+${compact.slice(1).replace(/\+/g, '')}`
    : compact.replace(/\+/g, '');

  return normalized.length > 0 ? normalized : undefined;
}
