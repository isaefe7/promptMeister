/** Client-side checks for the auth forms. Each returns an error code, or null when the value is valid. */

export const NICKNAME_MIN_LENGTH = 3;
export const NICKNAME_MAX_LENGTH = 20;
export const PASSWORD_MIN_LENGTH = 8;
/** bcrypt, used by Supabase Auth, ignores bytes after 72. */
export const PASSWORD_MAX_LENGTH = 72;
export const EMAIL_MAX_LENGTH = 254;

export type NicknameError = 'missing' | 'tooShort' | 'tooLong' | 'invalid';
export type EmailError = 'missing' | 'invalid';
export type PasswordError = 'missing' | 'tooShort' | 'tooLong' | 'weak' | 'containsNickname';
export type PasswordConfirmError = 'missing' | 'mismatch';

/** Characters as people count them (code points). */
function length(value: string): number {
  return Array.from(value).length;
}

/** Letters (Turkish ones included), digits, dot, underscore and hyphen; no spaces. */
const NICKNAME_PATTERN = /^[\p{L}\p{N}._-]+$/u;

export function validateNickname(value: string): NicknameError | null {
  const trimmed = value.trim();
  if (trimmed === '') return 'missing';
  if (length(trimmed) < NICKNAME_MIN_LENGTH) return 'tooShort';
  if (length(trimmed) > NICKNAME_MAX_LENGTH) return 'tooLong';
  if (!NICKNAME_PATTERN.test(trimmed)) return 'invalid';
  return null;
}

/**
 * Case-insensitive form for comparing a password with a nickname.
 * Lower-cases with the Turkish rules (İ → i, I → ı) and then treats ı as i, so "Isa", "ISA",
 * "ısa" and "isa" all match each other whichever way the visitor typed them.
 */
function foldForComparison(value: string): string {
  return value.normalize('NFC').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i');
}

/** True when the password contains the nickname (ignoring case). Too-short or invalid nicknames are ignored. */
export function passwordContainsNickname(password: string, nickname: string): boolean {
  const trimmed = nickname.trim();
  if (validateNickname(trimmed) !== null) return false;
  return foldForComparison(password).includes(foldForComparison(trimmed));
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$/u;

export function validateEmail(value: string): EmailError | null {
  const trimmed = value.trim();
  if (trimmed === '') return 'missing';
  if (trimmed.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(trimmed)) return 'invalid';
  return null;
}

/**
 * Rules for a new password. When the nickname is known (sign-up form, or the signed-in account on
 * the reset page) the password must not contain it. On the login form only `missing` applies
 * (see validateLoginPassword).
 */
export function validateNewPassword(value: string, nickname = ''): PasswordError | null {
  if (value === '') return 'missing';
  if (length(value) < PASSWORD_MIN_LENGTH) return 'tooShort';
  if (new TextEncoder().encode(value).length > PASSWORD_MAX_LENGTH) return 'tooLong';
  if (!/\p{L}/u.test(value) || !/\p{N}/u.test(value)) return 'weak';
  if (nickname !== '' && passwordContainsNickname(value, nickname)) return 'containsNickname';
  return null;
}

export function validateLoginPassword(value: string): PasswordError | null {
  return value === '' ? 'missing' : null;
}

/** The repeated password must match the first one exactly. */
export function validatePasswordConfirm(value: string, password: string): PasswordConfirmError | null {
  if (value === '') return 'missing';
  if (value !== password) return 'mismatch';
  return null;
}

export type DeleteConfirmError = 'missing' | 'mismatch';

/** Account deletion: the visitor types their own e-mail address (case and surrounding spaces ignored). */
export function validateDeleteConfirm(value: string, email: string): DeleteConfirmError | null {
  const typed = value.trim();
  if (typed === '') return 'missing';
  // Locale-independent on purpose: under tr-TR "I" lowercases to "ı", so "Isa@…" would not match "isa@…".
  return typed.toLowerCase() === email.trim().toLowerCase() ? null : 'mismatch';
}
