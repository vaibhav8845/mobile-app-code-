const INTERN_SITE_BASE_URL = 'https://internship.interviewaxis.com';
const MAIN_SITE_BASE_URL = 'https://www.interviewaxis.com';

export function normalizeAssetUrl(value?: string | null): string | undefined {
  if (!value) return undefined;

  const trimmedValue = String(value).trim();
  if (!trimmedValue) return undefined;

  if (/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue;
  }

  if (trimmedValue.startsWith('//')) {
    return `https:${trimmedValue}`;
  }

  if (trimmedValue.startsWith('/uploads/')) {
    return `${INTERN_SITE_BASE_URL}${trimmedValue}`;
  }

  if (trimmedValue.startsWith('/')) {
    return `${MAIN_SITE_BASE_URL}${trimmedValue}`;
  }

  return `${INTERN_SITE_BASE_URL}/uploads/${trimmedValue.replace(/^uploads\//i, '')}`;
}

export default normalizeAssetUrl;
