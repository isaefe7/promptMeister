import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber } from './format';

describe('formatDate', () => {
  it('formats dates in Turkish, independent of the machine time zone', () => {
    expect(formatDate(new Date('2026-11-30T00:00:00Z'), 'tr')).toBe('30 Kasım 2026');
    expect(formatDate(new Date('2026-01-01T23:30:00Z'), 'tr')).toBe('1 Ocak 2026');
  });
});

describe('formatNumber', () => {
  it('uses Turkish digit grouping', () => {
    expect(formatNumber(1240, 'tr')).toBe('1.240');
    expect(formatNumber(12, 'tr')).toBe('12');
  });
});
