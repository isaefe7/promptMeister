export interface MailtoInput {
  to: string;
  subject: string;
  body: string;
}

/**
 * Builds a mailto: URL (RFC 6068). Line breaks become CRLF and subject/body are
 * percent-encoded, so characters such as &, ?, # and % cannot break the query.
 */
export function buildMailtoUrl({ to, subject, body }: MailtoInput): string {
  const normalizedBody = body.replace(/\r\n|\r|\n/g, '\r\n');
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(normalizedBody)}`;
}
