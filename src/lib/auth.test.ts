import { describe, expect, it } from 'vitest';
import { parseSupabaseConfig } from './auth-config';
import { mapAuthError } from './auth-errors';
import {
  nicknameKey,
  normalizeOtpCode,
  passwordContainsNickname,
  validateDeleteConfirm,
  validateEmail,
  validateLoginPassword,
  validateNewPassword,
  validateNickname,
  validateOtpCode,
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

describe('nicknameKey', () => {
  it('treats look-alike nicknames as the same (matches public.nickname_key)', () => {
    expect(nicknameKey('Çağrı')).toBe('cagri');
    expect(nicknameKey('CAGRI')).toBe('cagri');
    expect(nicknameKey('Ali_Veli')).toBe(nicknameKey('ali.veli'));
    expect(nicknameKey('A1i.ve1i')).toBe('aliveli');
    expect(nicknameKey('ad0')).toBe('ado');
    expect(nicknameKey('İSA')).toBe(nicknameKey('isa'));
    // A decomposed "C + combining cedilla" is the same as "Ç".
    expect(nicknameKey('Çagri')).toBe('cagri');
  });
});

describe('validateNickname', () => {
  it('rejects other alphabets, invisible characters and separator-only names', () => {
    expect(validateNickname('аli')).toBe('invalid');
    expect(validateNickname('ali​')).toBe('invalid');
    expect(validateNickname('...')).toBe('tooShort');
    expect(validateNickname('a.b')).toBe('tooShort');
    expect(validateNickname('Çagri')).toBeNull();
  });

  it('checks presence, length and characters', () => {
    expect(validateNickname('  ')).toBe('missing');
    expect(validateNickname('ab')).toBe('tooShort');
    expect(validateNickname('x'.repeat(21))).toBe('tooLong');
    expect(validateNickname('ipek ışık')).toBe('invalid');
    expect(validateNickname('ipek@ışık')).toBe('invalid');
    expect(validateNickname(' İpek_Işık-2.0 ')).toBeNull();
    expect(validateNickname('çağrı')).toBeNull();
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
    expect(validateNewPassword('abcdefghijkl')).toBe('weak');
    expect(validateNewPassword('123456789012')).toBe('weak');
    expect(validateNewPassword('şifre1234')).toBe('tooShort');
    expect(validateNewPassword('deniz-7-lale')).toBeNull();
    expect(validateNewPassword(`a1${'ğ'.repeat(40)}`)).toBe('tooLong');
  });

  it('rejects passwords that contain the nickname, ignoring case', () => {
    expect(validateNewPassword('meister-2026', 'Meister')).toBe('containsNickname');
    expect(validateNewPassword('xxISA-1234-yy', 'isa')).toBe('containsNickname');
    expect(validateNewPassword('xxisa-1234-yy', 'ISA')).toBe('containsNickname');
    expect(validateNewPassword('xxIŞIK-1234-yy', 'ışık')).toBe('containsNickname');
    expect(validateNewPassword('başka-1234-yy', 'meister')).toBeNull();
    // Without a nickname, or with one too short to be checked, only the other rules apply.
    expect(validateNewPassword('meister-2026')).toBeNull();
    expect(validateNewPassword('abcd-1234-yy', 'ab')).toBeNull();
  });

  it('only requires a value on the login form', () => {
    expect(validateLoginPassword('')).toBe('missing');
    expect(validateLoginPassword('x')).toBeNull();
  });
});

describe('passwordContainsNickname', () => {
  it('folds Turkish dotted and dotless i', () => {
    expect(passwordContainsNickname('İSTANBUL34', 'istanbul')).toBe(true);
    expect(passwordContainsNickname('Istanbul34', 'ıstanbul')).toBe(true);
    expect(passwordContainsNickname('ankara06', 'istanbul')).toBe(false);
  });
});

describe('validatePasswordConfirm', () => {
  it('requires the same password again', () => {
    expect(validatePasswordConfirm('', 'abc12345')).toBe('missing');
    expect(validatePasswordConfirm('abc12346', 'abc12345')).toBe('mismatch');
    expect(validatePasswordConfirm('Abc12345', 'abc12345')).toBe('mismatch');
    expect(validatePasswordConfirm('abc12345', 'abc12345')).toBeNull();
  });
});

describe('validateDeleteConfirm', () => {
  it('requires the account e-mail, ignoring case and spaces', () => {
    expect(validateDeleteConfirm('  ', 'ad@ornek.com')).toBe('missing');
    expect(validateDeleteConfirm('baska@ornek.com', 'ad@ornek.com')).toBe('mismatch');
    expect(validateDeleteConfirm(' AD@Ornek.com ', 'ad@ornek.com')).toBeNull();
    // A phone keyboard capitalises the first letter; "I" must still match "i".
    expect(validateDeleteConfirm('Isa@example.com', 'isa@example.com')).toBeNull();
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
    expect(mapAuthError({ code: 'otp_expired' })).toBe('otpInvalid');
    expect(mapAuthError({ message: 'Token has expired or is invalid' })).toBe('otpInvalid');
    expect(mapAuthError('boom')).toBe('unknown');
    expect(mapAuthError({ code: 'something_new' })).toBe('unknown');
  });
});

describe('validateOtpCode', () => {
  it('accepts 6 digits (ignoring spaces and hyphens) and rejects other inputs', () => {
    expect(normalizeOtpCode(' 123-456 ')).toBe('123456');
    expect(validateOtpCode('')).toBe('missing');
    expect(validateOtpCode('   ')).toBe('missing');
    expect(validateOtpCode('12345')).toBe('invalid');
    expect(validateOtpCode('1234567')).toBe('invalid');
    expect(validateOtpCode('12ab56')).toBe('invalid');
    expect(validateOtpCode('123456')).toBeNull();
    expect(validateOtpCode('123 456')).toBeNull();
  });
});
