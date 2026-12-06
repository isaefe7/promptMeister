import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../scripts/choose-nickname';

describe('safeNextPath', () => {
  it('keeps same-site paths', () => {
    expect(safeNextPath('/tr/prompt-kutuphanesi/?seviye=orta', '/tr/')).toBe('/tr/prompt-kutuphanesi/?seviye=orta');
  });

  it('falls back for missing, external or protocol-relative targets', () => {
    expect(safeNextPath(null, '/tr/')).toBe('/tr/');
    expect(safeNextPath('https://evil.example/', '/tr/')).toBe('/tr/');
    expect(safeNextPath('//evil.example/', '/tr/')).toBe('/tr/');
    expect(safeNextPath('/\\evil.example', '/tr/')).toBe('/tr/');
    expect(safeNextPath('javascript:alert(1)', '/tr/')).toBe('/tr/');
  });
});
