import { describe, expect, it } from 'vitest';
import { parseSupabaseConfig } from './auth-config';
import { mapAuthError } from './auth-errors';
import {
  validateEmail,
  validateLoginPassword,
  validateName,
  validateNewPassword,
  validatePasswordConfirm,
} from './auth-validation';

describe('parseSupabaseConfig', () => {
  it('accepts a real project URL and key', () => {
    expect(parseSupabaseConfig('https://abcd.supabase.co/', ' key ')).toEqual({
      url: 'https://abcd.supabase.co',
      anonKey: 'key',
    });
    expect(parseSupabaseConfig('http://localhost:54321', 'key')?.url).toBe('http://localhost:54321');
  });

  it('rejects missing values, placeholders and insecure URLs', () => {
    expect(parseSupabaseConfig(undefined, 'key')).toBeUndefined();
    expect(parseSupabaseConfig('BURAYA_PROJECT_URL', 'BURAYA_ANON_KEY')).toBeUndefined();
    expect(parseSupabaseConfig('https://abcd.supabase.co', 'BURAYA_ANON_KEY')).toBeUndefined();
    expect(parseSupabaseConfig('http://abcd.supabase.co', 'key')).toBeUndefined();
  });
});

describe('validateName', () => {
  it('checks presence and length', () => {
    expect(validateName('  ')).toBe('missing');
    expect(validateName('A')).toBe('tooShort');
    expect(validateName('x'.repeat(101))).toBe('tooLong');
    expect(validateName('İpek Işık')).toBeNull();
  });
});

describe('validateEmail', () => {
  it('accepts common addresses', () => {
    expect(validateEmail('ad@ornek.com')).toBeNull();
    expect(validateEmail(' ad.soyad+etiket@alt.ornek.com.tr ')).toBeNull();
  });

  it('rejects empty and malformed addresses', () => {
    expect(validateEmail('')).toBe('missing');
    expect(validateEmail('ad@ornek')).toBe('invalid');
    expect(validateEmail('ad ornek@x.com')).toBe('invalid');
    expect(validateEmail('@ornek.com')).toBe('invalid');
    expect(validateEmail('ad@.com')).toBe('invalid');
  });
});

describe('validateNewPassword', () => {
  it('enforces length, letters and digits', () => {
    expect(validateNewPassword('')).toBe('missing');
    expect(validateNewPassword('abc12')).toBe('tooShort');
    expect(validateNewPassword('abcdefgh')).toBe('weak');
    expect(validateNewPassword('12345678')).toBe('weak');
    expect(validateNewPassword('şifre1234')).toBeNull();
    expect(validateNewPassword(`a1${'ğ'.repeat(40)}`)).toBe('tooLong');
  });

  it('only requires a value on the login form', () => {
    expect(validateLoginPassword('')).toBe('missing');
    expect(validateLoginPassword('x')).toBeNull();
  });
});

describe('validatePasswordConfirm', () => {
  it('requires a matching repeat', () => {
    expect(validatePasswordConfirm('abc12345', '')).toBe('missing');
    expect(validatePasswordConfirm('abc12345', 'abc12346')).toBe('mismatch');
    expect(validatePasswordConfirm('abc12345', 'abc12345')).toBeNull();
  });
});

describe('mapAuthError', () => {
  it('maps Supabase error codes', () => {
    expect(mapAuthError({ code: 'invalid_credentials', status: 400 })).toBe('invalidCredentials');
    expect(mapAuthError({ code: 'email_exists' })).toBe('userAlreadyExists');
    expect(mapAuthError({ code: 'over_email_send_rate_limit', status: 429 })).toBe('rateLimited');
    expect(mapAuthError({ code: 'same_password' })).toBe('samePassword');
  });

  it('falls back on status, name and message', () => {
    expect(mapAuthError({ status: 429 })).toBe('rateLimited');
    expect(mapAuthError({ name: 'AuthRetryableFetchError' })).toBe('network');
    expect(mapAuthError(new TypeError('Failed to fetch'))).toBe('network');
    expect(mapAuthError({ message: 'Invalid login credentials' })).toBe('invalidCredentials');
    expect(mapAuthError('boom')).toBe('unknown');
    expect(mapAuthError({ code: 'something_new' })).toBe('unknown');
  });
});
