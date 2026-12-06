/**
 * Types shared by the auth form component (build time) and its browser script.
 * Kept apart from auth-form.ts so the component can import them without touching the Supabase SDK.
 */
import type { AuthErrorKey } from '../lib/auth-errors';

export type AuthMode = 'login' | 'signup' | 'forgotPassword' | 'resetPassword';

export type AuthFieldKey = 'nickname' | 'email' | 'password' | 'passwordConfirm';

/** Fields of the account page (src/views/AccountView.astro). */
export type AccountFieldKey = 'currentPassword' | 'newPassword' | 'newPasswordConfirm' | 'deletePassword' | 'deleteConfirm';

/** Placeholder the script replaces with the visitor's e-mail address (always as text, never HTML). */
export const EMAIL_PLACEHOLDER = '{email}';

/** Strings the browser script needs, passed as JSON in a data attribute. */
export interface AuthFormStrings {
  /** Submit label while a request runs. */
  submitting: string;
  /** Announced after a successful request that leads to a redirect (login, sign-up with session, reset). */
  success: string;
  /** Shown in place of the form when the visitor has to check their e-mail; contains {email}. */
  doneTemplate: string;
  /** Login page only: shown instead of the form when a session already exists; contains {email}. */
  signedInTemplate: string;
  /** Validation messages per field and error code (codes from src/lib/auth-validation.ts). */
  errors: Record<AuthFieldKey, Partial<Record<string, string>>>;
  /** Messages for Supabase errors, keyed by src/lib/auth-errors.ts. */
  server: Record<AuthErrorKey, string>;
}
