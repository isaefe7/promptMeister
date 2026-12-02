import { describe, expect, it } from 'vitest';
import { buildMailtoUrl } from './mailto';

describe('buildMailtoUrl', () => {
  const to = 'iletisim@prompt-meister.com';

  it('encodes subject and body and leaves the address readable', () => {
    const url = buildMailtoUrl({ to, subject: 'Soru & öneri', body: 'Satır 1\nSatır 2 #%?😀' });
    expect(url.startsWith('mailto:iletisim@prompt-meister.com?subject=Soru%20%26%20%C3%B6neri&body=')).toBe(true);
    const body = new URL(url).searchParams.get('body');
    expect(body).toBe('Satır 1\r\nSatır 2 #%?😀');
  });

  it('normalizes every newline style to CRLF', () => {
    const url = buildMailtoUrl({ to, subject: 'a', body: 'x\r\ny\nz\rw' });
    expect(url.endsWith('body=x%0D%0Ay%0D%0Az%0D%0Aw')).toBe(true);
  });

  it('round-trips characters that would otherwise break the query string', () => {
    const subject = 'a=b&c?d#e+f%g';
    const url = buildMailtoUrl({ to, subject, body: '' });
    expect(new URL(url).searchParams.get('subject')).toBe(subject);
  });
});
