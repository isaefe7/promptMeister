/**
 * Chat sites the extension knows: which target profile suits them and where their message box is.
 * Selectors change when the sites change; they are tried in order, then any focused or visible editable box.
 */
export interface Site {
  id: string;
  name: string;
  hosts: string[];
  target: string;
  composer: string[];
}

export const SITES: Site[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    hosts: ['chatgpt.com', 'chat.openai.com'],
    target: 'gpt',
    composer: ['#prompt-textarea', 'div.ProseMirror[contenteditable="true"]', 'textarea[name="prompt-textarea"]'],
  },
  {
    id: 'claude',
    name: 'Claude',
    hosts: ['claude.ai'],
    target: 'claude',
    composer: ['div.ProseMirror[contenteditable="true"]', '[data-testid="chat-input"] [contenteditable="true"]', 'fieldset [contenteditable="true"]'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    hosts: ['gemini.google.com'],
    target: 'gemini',
    composer: ['rich-textarea .ql-editor[contenteditable="true"]', 'rich-textarea [contenteditable="true"]', 'div.ql-editor[contenteditable="true"]'],
  },
];

/** Match patterns for the manifest (content script + drag-and-drop). */
export const MATCHES = SITES.flatMap((s) => s.hosts.map((h) => `https://${h}/*`));

declare const __DEV__: boolean | undefined;

/** The dev build (end-to-end test) treats a local page as a chat site with a ChatGPT-like message box. */
const DEV_SITE: Site = { id: 'dev', name: 'Yerel test', hosts: ['127.0.0.1', 'localhost'], target: 'claude', composer: ['#prompt-textarea'] };

export function siteFor(hostname: string): Site | undefined {
  const host = hostname.toLowerCase();
  if (typeof __DEV__ !== 'undefined' && __DEV__ && DEV_SITE.hosts.includes(host)) return DEV_SITE;
  return SITES.find((s) => s.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
}
