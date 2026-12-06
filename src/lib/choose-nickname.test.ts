import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../scripts/choose-nickname';

const origin = 'https://prompt-meister.com';
const blocked = ['/tr/kullanici-adi/', '/en/nickname/'];
const bs = String.fromCharCode(92);

describe('safeNextPath', () => {
  it('keeps same-site paths with their query', () => {
    expect(safeNextPath('/tr/prompt-kutuphanesi/?seviye=orta', '/tr/', origin, blocked)).toBe(
      '/tr/prompt-kutuphanesi/?seviye=orta',
    );
  });

  it('falls back for missing, external or protocol-relative targets', () => {
    for (const raw of [null, '', 'https://evil.example/', '//evil.example/', `/${bs}evil.example`, 'javascript:alert(1)']) {
      expect(safeNextPath(raw, '/tr/', origin, blocked)).toBe('/tr/');
    }
  });

  it('falls back when tabs or line breaks would turn the path into another host', () => {
    for (const raw of ['/\t/evil.example/', '/\n/evil.example/', '/\r/evil.example/', '/\u0000/x', '/\u007F/x']) {
      expect(safeNextPath(raw, '/tr/', origin, blocked)).toBe('/tr/');
    }
  });

  it('never returns the choose page itself', () => {
    expect(safeNextPath('/tr/kullanici-adi/', '/tr/', origin, blocked)).toBe('/tr/');
    expect(safeNextPath('/en/nickname?next=/en/nickname/', '/en/', origin, blocked)).toBe('/en/');
  });
});
