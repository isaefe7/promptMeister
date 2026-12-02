/** Client-side checks for the auth forms. Each returns an error code, or null when the value is valid. */

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 100;
export const PASSWORD_MIN_LENGTH = 8;
/** bcrypt, used by Supabase Auth, ignores bytes after 72. */
export const PASSWORD_MAX_LENGTH = 72;
export const EMAIL_MAX_LENGTH = 254;

export type NameError = 'missing' | 'tooShort' | 'tooLong';
export type EmailError = 'missing' | 'invalid';
export type PasswordError = 'missing' | 'tooShort' | 'tooLong' | 'weak';
export type PasswordConfirmError = 'missing' | 'mismatch';

/** Characters as people count them (code points). */
function length(value: string): number {
  return Array.from(value).length;
}

export function validateName(value: string): NameError | null {
  const trimmed = value.trim();
  if (trimmed === '') return 'missing';
  if (length(trimmed) < NAME_MIN_LENGTH) return 'tooShort';
  if (length(trimmed) > NAME_MAX_LENGTH) return 'tooLong';
  return null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$/u;

export function validateEmail(value: string): EmailError | null {
  const trimmed = value.trim();
  if (trimmed === '') return 'missing';
  if (trimmed.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(trimmed)) return 'invalid';
  return null;
}

/** Rules for a new password. On the login form only `missing` applies (see validateLoginPassword). */
export function validateNewPassword(value: string): PasswordError | null {
  if (value === '') return 'missing';
  if (length(value) < PASSWORD_MIN_LENGTH) return 'tooShort';
  if (new TextEncoder().encode(value).length > PASSWORD_MAX_LENGTH) return 'tooLong';
  if (!/\p{L}/u.test(value) || !/\p{N}/u.test(value)) return 'weak';
  return null;
}

export function validateLoginPassword(value: string): PasswordError | null {
  return value === '' ? 'missing' : null;
}

export function validatePasswordConfirm(password: string, confirm: string): PasswordConfirmError | null {
  if (confirm === '') return 'missing';
  return confirm === password ? null : 'mismatch';
}
