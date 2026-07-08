const MAIN_APP_PROFILE_IMAGE_BASE_URL = 'https://www.interviewaxis.com/build/profile/user/profile-image/';

export function normalizeProfileImageUrl(value?: string | null): string | undefined {
  if (!value) return undefined;

  const trimmedValue = String(value).trim();
  if (!trimmedValue) return undefined;

  if (/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue;
  }

  if (trimmedValue.startsWith('//')) {
    return `https:${trimmedValue}`;
  }

  if (trimmedValue.startsWith('/')) {
    return `https://www.interviewaxis.com${trimmedValue}`;
  }

  return `${MAIN_APP_PROFILE_IMAGE_BASE_URL}${trimmedValue}`;
}

export default normalizeProfileImageUrl;
