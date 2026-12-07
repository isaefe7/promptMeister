/** Maps errors from Supabase Auth to keys of the `auth.server` dictionary. */

export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'otpInvalid'
  | 'userAlreadyExists'
  | 'weakPassword'
  | 'samePassword'
  | 'rateLimited'
  | 'signupDisabled'
  | 'sessionMissing'
  | 'network'
  | 'unknown';

interface ErrorLike {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
}

const BY_CODE: Record<string, AuthErrorKey> = {
  invalid_credentials: 'invalidCredentials',
  email_not_confirmed: 'emailNotConfirmed',
  otp_expired: 'otpInvalid',
  otp_disabled: 'otpInvalid',
  user_already_exists: 'userAlreadyExists',
  email_exists: 'userAlreadyExists',
  weak_password: 'weakPassword',
  same_password: 'samePassword',
  over_request_rate_limit: 'rateLimited',
  over_email_send_rate_limit: 'rateLimited',
  over_sms_send_rate_limit: 'rateLimited',
  signup_disabled: 'signupDisabled',
  email_provider_disabled: 'signupDisabled',
  session_not_found: 'sessionMissing',
  session_expired: 'sessionMissing',
  refresh_token_not_found: 'sessionMissing',
  refresh_token_already_used: 'sessionMissing',
};

export function mapAuthError(error: unknown): AuthErrorKey {
  if (typeof error !== 'object' || error === null) return 'unknown';
  const { code, status, name, message } = error as ErrorLike;
  if (typeof code === 'string' && code in BY_CODE) return BY_CODE[code] as AuthErrorKey;
  if (name === 'AuthSessionMissingError') return 'sessionMissing';
  if (name === 'AuthRetryableFetchError' || (error instanceof TypeError && /fetch/i.test(String(message)))) {
    return 'network';
  }
  if (status === 429) return 'rateLimited';
  if (typeof message === 'string' && /invalid login credentials/i.test(message)) return 'invalidCredentials';
  if (typeof message === 'string' && /token has expired or is invalid|invalid otp|otp.*expired/i.test(message)) {
    return 'otpInvalid';
  }
  return 'unknown';
}
