/**
 * Content script: runs on the known chat sites (and on any page when the toolbar button is clicked).
 * Dropping a .upm file on the page opens the panel instead of attaching the file; hold Alt to attach it as usual.
 */
import { createFloatButton } from './float.js';
import { browserLang, messages, resolveLang } from './i18n.js';
import { MIN_LENGTH } from './improve.js';
import { diagnose, findComposer, insertText, readText, replaceText } from './inject.js';
import { createPanel, type Panel } from './panel.js';
import { siteFor } from './sites.js';
import { Store, type Settings } from './store.js';

declare global {
  interface Window {
    __syntaprompt?: Panel;
  }
}

const isUpmFile = (f: File) => /\.upm(\.md)?$/i.test(f.name);

function start(): Panel {
  const site = siteFor(location.hostname);
  let lastFocused: Element | null = null;
  document.addEventListener('focusin', (e) => {
    const t = e.target as Element;
    if (t.tagName !== 'SYNTAPROMPT-PANEL') lastFocused = t;
  }, true);

  const panel = createPanel({
    site,
    store: new Store(),
    insert(text) {
      const box = findComposer(document, site, lastFocused);
      return box ? insertText(box, text) : false;
    },
    copy: (text) => navigator.clipboard.writeText(text),
    readComposer() {
      const box = findComposer(document, site, lastFocused);
      return box ? readText(box) : undefined;
    },
    replace(text) {
      const box = findComposer(document, site, lastFocused);
      return box ? replaceText(box, text) : false;
    },
    meister: (request) => chrome.runtime.sendMessage(request),
    diagnose: () => ({
      version: chrome.runtime.getManifest().version,
      host: location.hostname,
      path: location.pathname.split('/').slice(0, 2).join('/'),
      site: site?.id ?? null,
      target: site?.target ?? 'generic',
      ...diagnose(document, site, lastFocused),
      browser: navigator.userAgent.replace(/\s*\([^)]*\)/g, ' ').trim(),
    }),
  });

  // The "improve" button next to the chat box, on the known chat sites only (it can be turned off in the panel).
  if (site) {
    const button = createFloatButton({
      composer: () => findComposer(document, site, lastFocused),
      onClick: () => panel.improve(),
      minLength: MIN_LENGTH,
      read: readText,
      text: messages(browserLang()),
    });
    const store = new Store();
    const apply = (s: Settings) => {
      button.setEnabled(s.floatButton);
      button.setText(messages(resolveLang(s.lang)));
    };
    void store.settings().then(apply);
    store.onSettings(apply);
  }

  // Without a cancelled dragover the browser never fires drop (it would open the file instead).
  window.addEventListener('dragover', (e) => {
    if (!e.altKey && e.dataTransfer?.types.includes('Files')) e.preventDefault();
  });
  // Capture phase, so the site's own upload handler does not take the file first.
  window.addEventListener(
    'drop',
    (e) => {
      if (e.altKey) return;
      const file = [...(e.dataTransfer?.files ?? [])].find(isUpmFile);
      if (!file) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void file.text().then((t) => panel.load(t, file.name));
    },
    true,
  );

  chrome.runtime.onMessage.addListener((msg: unknown) => {
    const type = (msg as { type?: string })?.type;
    if (type === 'syntaprompt:toggle') {
      if (panel.isOpen()) panel.close();
      else panel.open();
    } else if (type === 'syntaprompt:improve') {
      panel.improve();
    }
  });
  return panel;
}

// The toolbar button may inject this script into a page that already has it.
if (!window.__syntaprompt) window.__syntaprompt = start();
