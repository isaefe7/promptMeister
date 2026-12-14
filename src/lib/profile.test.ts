import { describe, expect, it } from 'vitest';
import { MAX_SOURCE_LENGTH } from './lab-compiler';
import {
  BIO_MAX_LENGTH,
  computeStatusExpiration,
  isStatusActive,
  normalizeGithubHandle,
  profileInitials,
  sanitizeProfileRow,
  STATUS_TEXT_MAX_LENGTH,
  validateGithubHandle,
  validateHttpUrl,
  validateMaxLength,
} from './profile';
import { countCharacters, PROMPT_MAX_CHARS } from '../scripts/char-counter';

describe('profile validation & normalisation', () => {
  it('validates http/https URLs and allows empty values', () => {
    expect(validateHttpUrl('')).toBeNull();
    expect(validateHttpUrl('https://prompt-meister.com')).toBeNull();
    expect(validateHttpUrl('http://example.org/path')).toBeNull();
    expect(validateHttpUrl('javascript:alert(1)')).toBe('invalid');
    expect(validateHttpUrl('not-a-url')).toBe('invalid');
    expect(validateHttpUrl(`https://example.com/${'a'.repeat(210)}`)).toBe('tooLong');
  });

  it('normalises and validates GitHub handles and pasted profile URLs', () => {
    expect(normalizeGithubHandle(' @isaefe7 ')).toBe('isaefe7');
    expect(normalizeGithubHandle('https://github.com/isaefe7/')).toBe('isaefe7');
    expect(validateGithubHandle('')).toBeNull();
    expect(validateGithubHandle('@isaefe7')).toBeNull();
    expect(validateGithubHandle('https://github.com/isa-efe-7')).toBeNull();
    expect(validateGithubHandle('-bad')).toBe('invalid');
    expect(validateGithubHandle('bad--name')).toBe('invalid');
    expect(validateGithubHandle('a'.repeat(40))).toBe('tooLong');
  });

  it('checks bio and text lengths by code points', () => {
    expect(validateMaxLength('Kısa biyografi', BIO_MAX_LENGTH)).toBeNull();
    expect(validateMaxLength('x'.repeat(BIO_MAX_LENGTH + 1), BIO_MAX_LENGTH)).toBe('tooLong');
  });

  it('sanitises untrusted profile rows and computes Turkish-aware initials', () => {
    const clean = sanitizeProfileRow({
      display_name: '  İsa Efe  ',
      bio: 'Prompt mühendisliği',
      expertise_level: 'advanced',
      interests: ['coding', 'automation', 'unknown-tag', 'coding'],
      preferred_locale: 'tr',
      public_profile: true,
    });
    expect(clean.display_name).toBe('İsa Efe');
    expect(clean.expertise_level).toBe('advanced');
    expect(clean.interests).toEqual(['coding', 'automation']);
    expect(clean.preferred_locale).toBe('tr');
    expect(clean.public_profile).toBe(true);
    expect(profileInitials('İsa Efe', 'isaefe7', 'test@example.com')).toBe('İE');
    expect(profileInitials('', 'meister', 'test@example.com')).toBe('ME');
  });

  it('sanitises status and appearance fields and evaluates status expiration', () => {
    const now = new Date('2026-12-09T12:00:00.000Z');
    const exp1h = computeStatusExpiration('1h', now);
    expect(exp1h).toBe('2026-12-09T13:00:00.000Z');
    expect(computeStatusExpiration('never', now)).toBeNull();

    const row = sanitizeProfileRow({
      status_emoji: '🎯',
      status_text: 'x'.repeat(STATUS_TEXT_MAX_LENGTH + 15),
      status_busy: true,
      status_expires_at: exp1h,
      status_visibility: 'members',
      preferred_theme: 'dark',
      preferred_contrast: 'more',
      preferred_tab_size: 2,
      reduced_motion: true,
    });
    expect(row.status_emoji).toBe('🎯');
    expect(row.status_text.length).toBe(STATUS_TEXT_MAX_LENGTH);
    expect(row.status_busy).toBe(true);
    expect(row.status_visibility).toBe('members');
    expect(row.preferred_theme).toBe('dark');
    expect(row.preferred_contrast).toBe('more');
    expect(row.preferred_tab_size).toBe(2);
    expect(row.reduced_motion).toBe(true);

    expect(isStatusActive(row, now)).toBe(true);
    expect(isStatusActive(row, new Date('2026-12-09T13:00:01.000Z'))).toBe(false);
    expect(
      isStatusActive({ status_emoji: '', status_text: '', status_busy: false, status_expires_at: null }, now),
    ).toBe(false);
  });
});

describe('prompt character limit', () => {
  it('enforces a 3000-character limit across prompt fields and paste input', () => {
    expect(PROMPT_MAX_CHARS).toBe(3000);
    expect(MAX_SOURCE_LENGTH).toBe(3000);
    expect(countCharacters('Merhaba 🌟')).toBe(9);
  });
});
