/** Client-side checks for the auth forms. Each returns an error code, or null when the value is valid. */

export const NICKNAME_MIN_LENGTH = 3;
export const NICKNAME_MAX_LENGTH = 20;
export const PASSWORD_MIN_LENGTH = 12;
/** bcrypt, used by Supabase Auth, ignores bytes after 72. */
export const PASSWORD_MAX_LENGTH = 72;
export const EMAIL_MAX_LENGTH = 254;
export const OTP_LENGTH = 6;

export type NicknameError = 'missing' | 'tooShort' | 'tooLong' | 'invalid';
export type EmailError = 'missing' | 'invalid';
export type PasswordError = 'missing' | 'tooShort' | 'tooLong' | 'weak' | 'containsNickname';
export type PasswordConfirmError = 'missing' | 'mismatch';
export type OtpCodeError = 'missing' | 'invalid';

/** Characters as people count them (code points). */
function length(value: string): number {
  return Array.from(value).length;
}

/**
 * ASCII letters and digits, the Turkish letters, dot, underscore and hyphen; no spaces. Other alphabets are
 * left out on purpose: they allow look-alikes (Cyrillic "а" for "a"). Same rule as public.nickname_is_valid
 * in supabase/migrations/.
 */
const NICKNAME_PATTERN = /^[A-Za-z0-9ÇçĞğİıÖöŞşÜü._-]+$/;

/**
 * Comparison key for nicknames, the same as public.nickname_key in the database: NFC, Turkish letters
 * folded to ASCII, 0 -> o, 1 -> l, lower case, separators removed. Equal keys mean "the same name".
 */
export function nicknameKey(value: string): string {
  const from = 'İIıÇçĞğÖöŞşÜüÂâÎîÛû01';
  const to = 'iiiccggoossuuaaiiuuol';
  const folded = Array.from(value.trim().normalize('NFC'), (char) => {
    const index = from.indexOf(char);
    return index === -1 ? char : (to[index] ?? char);
  }).join('');
  return folded.toLowerCase().replace(/[._-]/g, '');
}

export function validateNickname(value: string): NicknameError | null {
  const trimmed = value.trim().normalize('NFC');
  if (trimmed === '') return 'missing';
  // At least three letters or digits, not counting the separators (". _ -" alone is not a name).
  if (length(trimmed) < NICKNAME_MIN_LENGTH || length(nicknameKey(trimmed)) < NICKNAME_MIN_LENGTH) return 'tooShort';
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

/** Strips spaces and hyphens from a typed or pasted 6-digit verification code. */
export function normalizeOtpCode(value: string): string {
  return value.replace(/[\s-]+/g, '');
}

/** Checks a 6-digit numeric e-mail verification code. */
export function validateOtpCode(value: string): OtpCodeError | null {
  const normalized = normalizeOtpCode(value);
  if (normalized === '') return 'missing';
  return /^[0-9]{6}$/.test(normalized) ? null : 'invalid';
}
