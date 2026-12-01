/**
 * Topics offered in the contact form. The ids are option values and can preselect
 * the form through the URL, e.g. /tr/iletisim/?konu=prompt-onerisi.
 * Labels and descriptions live in the dictionary (src/i18n/<locale>/contact.ts).
 */
export const CONTACT_TOPICS = ['genel', 'prompt-onerisi', 'is-birligi', 'hata-bildirimi', 'basin-ve-medya'] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

/** URL query parameter that preselects a topic. */
export const TOPIC_QUERY_PARAM = 'konu';

/** Message length limits in characters (Unicode code points). */
export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 1500;

/** The counter is announced to screen readers only from this many remaining characters on. */
export const MESSAGE_NEAR_LIMIT = 150;
