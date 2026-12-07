/**
 * Profile constants, validation and normalisation helpers shared by the Account page and tests.
 */

export const DISPLAY_NAME_MAX_LENGTH = 60;
export const ROLE_TITLE_MAX_LENGTH = 80;
export const BIO_MAX_LENGTH = 300;
export const LOCATION_MAX_LENGTH = 60;
export const URL_MAX_LENGTH = 200;
export const GITHUB_MAX_LENGTH = 39;
export const PREFERRED_MODELS_MAX_LENGTH = 120;
/** Maximum source image size accepted before client-side resizing (5 MB). */
export const AVATAR_MAX_INPUT_BYTES = 5 * 1024 * 1024;
/** Output square size (px) of re-encoded avatars uploaded to Supabase Storage. */
export const AVATAR_DIMENSION_PX = 256;

export const PROFILE_EXPERTISE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type ProfileExpertiseLevel = (typeof PROFILE_EXPERTISE_LEVELS)[number];

export const PROFILE_INTEREST_KEYS = [
  'writing',
  'coding',
  'data',
  'learning',
  'productivity',
  'creative',
  'automation',
] as const;
export type ProfileInterestKey = (typeof PROFILE_INTEREST_KEYS)[number];

export const PROFILE_LOCALES = ['tr', 'en'] as const;
export type ProfileLocalePref = (typeof PROFILE_LOCALES)[number];

export interface UserProfile {
  display_name: string;
  role_title: string;
  bio: string;
  location: string;
  website_url: string;
  github_handle: string;
  social_url: string;
  expertise_level: '' | ProfileExpertiseLevel;
  interests: ProfileInterestKey[];
  preferred_models: string;
  preferred_locale: '' | ProfileLocalePref;
  avatar_url: string;
  public_profile: boolean;
}

export const EMPTY_USER_PROFILE: UserProfile = {
  display_name: '',
  role_title: '',
  bio: '',
  location: '',
  website_url: '',
  github_handle: '',
  social_url: '',
  expertise_level: '',
  interests: [],
  preferred_models: '',
  preferred_locale: '',
  avatar_url: '',
  public_profile: false,
};

export type ProfileFieldError = 'tooLong' | 'invalid';

function codePointLength(value: string): number {
  return Array.from(value).length;
}

export function validateMaxLength(value: string, max: number): ProfileFieldError | null {
  return codePointLength(value.trim()) > max ? 'tooLong' : null;
}

/** Validates an optional http:// or https:// URL (max 200 characters). */
export function validateHttpUrl(value: string): ProfileFieldError | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  if (codePointLength(trimmed) > URL_MAX_LENGTH) return 'tooLong';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'invalid';
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'invalid';
  if (!parsed.hostname || !parsed.hostname.includes('.')) return 'invalid';
  return null;
}

/**
 * Normalises a GitHub handle: strips leading `@` or a pasted `https://github.com/<handle>` URL.
 */
export function normalizeGithubHandle(value: string): string {
  let cleaned = value.trim();
  if (cleaned === '') return '';
  cleaned = cleaned.replace(/^https?:\/\/(?:www\.)?github\.com\//i, '');
  cleaned = cleaned.replace(/^@/, '');
  cleaned = cleaned.replace(/\/+$/, '');
  return cleaned;
}

const GITHUB_HANDLE_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export function validateGithubHandle(value: string): ProfileFieldError | null {
  const handle = normalizeGithubHandle(value);
  if (handle === '') return null;
  if (handle.length > GITHUB_MAX_LENGTH) return 'tooLong';
  if (!GITHUB_HANDLE_PATTERN.test(handle) || handle.includes('--')) return 'invalid';
  return null;
}

/** Converts an untrusted database row into a safe `UserProfile`. */
export function sanitizeProfileRow(raw: unknown): UserProfile {
  if (typeof raw !== 'object' || raw === null) return { ...EMPTY_USER_PROFILE, interests: [] };
  const row = raw as Record<string, unknown>;
  const str = (key: string, max: number) =>
    typeof row[key] === 'string' ? Array.from((row[key] as string).trim()).slice(0, max).join('') : '';

  const expertise =
    typeof row.expertise_level === 'string' &&
    (PROFILE_EXPERTISE_LEVELS as readonly string[]).includes(row.expertise_level)
      ? (row.expertise_level as ProfileExpertiseLevel)
      : '';

  const localePref =
    typeof row.preferred_locale === 'string' && (PROFILE_LOCALES as readonly string[]).includes(row.preferred_locale)
      ? (row.preferred_locale as ProfileLocalePref)
      : '';

  const allowedInterests = new Set<string>(PROFILE_INTEREST_KEYS);
  const interests = Array.isArray(row.interests)
    ? Array.from(
        new Set(
          row.interests.filter((item): item is ProfileInterestKey => typeof item === 'string' && allowedInterests.has(item)),
        ),
      )
    : [];

  return {
    display_name: str('display_name', DISPLAY_NAME_MAX_LENGTH),
    role_title: str('role_title', ROLE_TITLE_MAX_LENGTH),
    bio: typeof row.bio === 'string' ? Array.from(row.bio).slice(0, BIO_MAX_LENGTH).join('') : '',
    location: str('location', LOCATION_MAX_LENGTH),
    website_url: str('website_url', URL_MAX_LENGTH),
    github_handle: str('github_handle', GITHUB_MAX_LENGTH),
    social_url: str('social_url', URL_MAX_LENGTH),
    expertise_level: expertise,
    interests,
    preferred_models: str('preferred_models', PREFERRED_MODELS_MAX_LENGTH),
    preferred_locale: localePref,
    avatar_url: str('avatar_url', 500),
    public_profile: row.public_profile === true,
  };
}

/** Builds 1-2 monogram initials from display name, nickname or e-mail for the avatar placeholder. */
export function profileInitials(displayName: string, nickname: string, email: string): string {
  const source = displayName.trim() || nickname.trim() || email.split('@')[0]?.trim() || '';
  if (!source) return '?';
  const words = source.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    const first = Array.from(words[0] ?? '')[0] ?? '';
    const second = Array.from(words[1] ?? '')[0] ?? '';
    return `${first}${second}`.toLocaleUpperCase('tr-TR');
  }
  return Array.from(source).slice(0, 2).join('').toLocaleUpperCase('tr-TR');
}
